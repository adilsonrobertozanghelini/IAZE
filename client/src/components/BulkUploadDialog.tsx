import { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Upload, X, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface FileToUpload {
  file: File;
  title: string;
  status: "pending" | "uploading" | "success" | "error";
  progress: number;
  error?: string;
}

interface BulkUploadDialogProps {
  isOpen: boolean;
  onClose: () => void;
  categoryId: number;
  onUploadSuccess?: () => void;
  onUpload: (file: File, title: string, categoryId: number) => Promise<void>;
}

export default function BulkUploadDialog({
  isOpen,
  onClose,
  categoryId,
  onUploadSuccess,
  onUpload,
}: BulkUploadDialogProps) {
  const [files, setFiles] = useState<FileToUpload[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    const newFiles: FileToUpload[] = selectedFiles.map((file) => ({
      file,
      title: file.name.replace(/\.[^/.]+$/, ""), // Remove extension
      status: "pending",
      progress: 0,
    }));
    setFiles((prev) => [...prev, ...newFiles]);
  };

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUploadAll = async () => {
    if (files.length === 0) {
      toast.error("Selecione pelo menos um arquivo");
      return;
    }

    setIsUploading(true);
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < files.length; i++) {
      const fileToUpload = files[i];
      try {
        setFiles((prev) =>
          prev.map((f, idx) =>
            idx === i ? { ...f, status: "uploading", progress: 0 } : f
          )
        );

        await onUpload(fileToUpload.file, fileToUpload.title, categoryId);

        setFiles((prev) =>
          prev.map((f, idx) =>
            idx === i ? { ...f, status: "success", progress: 100 } : f
          )
        );
        successCount++;
      } catch (error: any) {
        setFiles((prev) =>
          prev.map((f, idx) =>
            idx === i
              ? {
                  ...f,
                  status: "error",
                  error: error?.message || "Erro ao enviar",
                }
              : f
          )
        );
        errorCount++;
      }
    }

    setIsUploading(false);

    if (successCount > 0) {
      toast.success(`${successCount} foto(s) enviada(s) com sucesso!`);
      onUploadSuccess?.();
    }

    if (errorCount > 0) {
      toast.error(`${errorCount} foto(s) falharam ao enviar`);
    }

    // Clear successful uploads after a delay
    setTimeout(() => {
      setFiles((prev) => prev.filter((f) => f.status !== "success"));
    }, 2000);
  };

  const handleClose = () => {
    if (!isUploading) {
      setFiles([]);
      onClose();
    }
  };

  const pendingCount = files.filter((f) => f.status === "pending").length;
  const successCount = files.filter((f) => f.status === "success").length;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Upload em Lote de Fotos</DialogTitle>
          <DialogDescription>
            Selecione várias fotos para enviar de uma vez. O título será
            preenchido automaticamente com o nome do arquivo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* File Input Area */}
          <div
            className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-amber-400 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-slate-900 font-medium">
              Clique para selecionar fotos
            </p>
            <p className="text-sm text-slate-600">
              ou arraste arquivos aqui
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {/* Files List */}
          {files.length > 0 && (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {files.map((fileItem, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg"
                >
                  {/* Status Icon */}
                  <div className="flex-shrink-0">
                    {fileItem.status === "success" && (
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                    )}
                    {fileItem.status === "error" && (
                      <AlertCircle className="w-5 h-5 text-red-500" />
                    )}
                    {fileItem.status === "uploading" && (
                      <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                    )}
                    {fileItem.status === "pending" && (
                      <div className="w-5 h-5 border-2 border-slate-300 rounded-full" />
                    )}
                  </div>

                  {/* File Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {fileItem.title}
                    </p>
                    <p className="text-xs text-slate-600">
                      {(fileItem.file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                    {fileItem.error && (
                      <p className="text-xs text-red-600">{fileItem.error}</p>
                    )}
                  </div>

                  {/* Progress Bar */}
                  {fileItem.status === "uploading" && (
                    <div className="w-24">
                      <Progress value={fileItem.progress} className="h-1" />
                    </div>
                  )}

                  {/* Remove Button */}
                  {fileItem.status === "pending" && (
                    <button
                      onClick={() => handleRemoveFile(index)}
                      className="flex-shrink-0 text-slate-400 hover:text-red-600 transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Stats */}
          {files.length > 0 && (
            <div className="text-sm text-slate-600 text-center">
              {pendingCount > 0 && (
                <p>
                  {pendingCount} arquivo(s) pendente(s) | {successCount}{" "}
                  enviado(s)
                </p>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 justify-end">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={isUploading}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleUploadAll}
              disabled={isUploading || files.length === 0}
              className="gap-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-900"
            >
              <Upload className="w-4 h-4" />
              {isUploading
                ? `Enviando (${successCount}/${files.length})`
                : `Enviar ${files.length} Foto(s)`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

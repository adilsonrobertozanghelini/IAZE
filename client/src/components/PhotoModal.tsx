import {
  Dialog,
  DialogContent,
  DialogClose,
} from "@/components/ui/dialog";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
  photo: {
    id: number;
    title: string;
    description?: string;
    fileUrl: string;
    fileName: string;
  } | null;
  onDownload?: (photo: any) => void;
  isDownloading?: boolean;
}

export default function PhotoModal({
  isOpen,
  onClose,
  photo,
  onDownload,
  isDownloading = false,
}: PhotoModalProps) {
  if (!photo) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl w-full max-h-[90vh] p-0 bg-slate-900 border-slate-700">
        <DialogClose className="absolute top-4 right-4 z-50 bg-slate-800 hover:bg-slate-700 text-white rounded-full p-2 transition-colors">
          <X className="w-5 h-5" />
        </DialogClose>

        <div className="flex flex-col h-full max-h-[90vh] overflow-y-auto">
          {/* Image Container */}
          <div className="flex items-center justify-center bg-slate-950 flex-1 min-h-[400px] p-4">
            <img
              src={photo.fileUrl}
              alt={photo.title}
              className="max-w-full max-h-[calc(90vh-200px)] object-contain rounded-lg"
            />
          </div>

          {/* Info Footer */}
          <div className="bg-slate-800 border-t border-slate-700 p-6">
            <h2 className="text-2xl font-bold text-white mb-2">{photo.title}</h2>
            {photo.description && (
              <p className="text-slate-300 mb-4">{photo.description}</p>
            )}
            <p className="text-sm text-slate-500 mb-4">Arquivo: {photo.fileName}</p>

            {/* Action Buttons */}
            <div className="flex gap-3">
              {onDownload && (
                <Button
                  onClick={() => {
                    onDownload(photo);
                    onClose();
                  }}
                  disabled={isDownloading}
                  className="gap-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-900 flex-1"
                >
                  <Download className="w-4 h-4" />
                  {isDownloading ? "Baixando..." : "Baixar Foto"}
                </Button>
              )}
              <Button
                onClick={onClose}
                variant="outline"
                className="gap-2"
              >
                <X className="w-4 h-4" />
                Fechar
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

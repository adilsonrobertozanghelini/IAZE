import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Plus, Trash2, Upload, ImageIcon } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import BulkUploadDialog from "@/components/BulkUploadDialog";

export default function AdminDashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<"categories" | "photos">("categories");
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);

  // Queries
  const categoriesQuery = trpc.categories.list.useQuery();
  const photosQuery = trpc.photos.listAll.useQuery();

  // Mutations
  const createCategoryMutation = trpc.categories.create.useMutation({
    onSuccess: () => {
      toast.success("Categoria criada com sucesso!");
      categoriesQuery.refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao criar categoria");
    },
  });

  const deleteCategoryMutation = trpc.categories.delete.useMutation({
    onSuccess: () => {
      toast.success("Categoria deletada com sucesso!");
      categoriesQuery.refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao deletar categoria");
    },
  });

  const uploadPhotoMutation = trpc.photos.upload.useMutation({
    onSuccess: () => {
      toast.success("Foto enviada com sucesso!");
      photosQuery.refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao enviar foto");
    },
  });

  const deletePhotoMutation = trpc.photos.delete.useMutation({
    onSuccess: () => {
      toast.success("Foto deletada com sucesso!");
      photosQuery.refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao deletar foto");
    },
  });

  const handleBulkUpload = async (file: File, title: string, categoryId: number) => {
    return new Promise<void>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = (reader.result as string).split(",")[1];
          await uploadPhotoMutation.mutateAsync({
            categoryId,
            title,
            description: undefined,
            fileName: file.name,
            fileData: base64,
            mimeType: file.type,
            fileSizeBytes: file.size,
            displayOrder: categoryPhotos.length,
          });
          resolve();
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = () => reject(new Error("Erro ao ler arquivo"));
      reader.readAsDataURL(file);
    });
  };

  const handleBulkUploadSuccess = () => {
    setIsBulkUploadOpen(false);
    photosQuery.refetch();
  };

  const categories = categoriesQuery.data || [];
  const photos = photosQuery.data || [];
  const categoryPhotos = selectedCategory
    ? photos.filter(p => p.categoryId === selectedCategory)
    : [];

  const handleCreateCategory = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const description = formData.get("description") as string;

    if (!name) {
      toast.error("Nome é obrigatório");
      return;
    }

    // Gerar slug automaticamente a partir do nome
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");

    await createCategoryMutation.mutateAsync({
      name,
      slug,
      description: description || undefined,
      displayOrder: categories.length,
    });

    e.currentTarget.reset();
  };

  const handleUploadPhoto = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!selectedCategory) {
      toast.error("Selecione uma categoria");
      return;
    }

    const formData = new FormData(e.currentTarget);
    const title = formData.get("title") as string;
    const description = formData.get("description") as string;
    const file = formData.get("file") as File;

    if (!title || !file) {
      toast.error("Título e arquivo são obrigatórios");
      return;
    }

    // Convert file to base64
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = (reader.result as string).split(",")[1];
      await uploadPhotoMutation.mutateAsync({
        categoryId: selectedCategory,
        title,
        description: description || undefined,
        fileName: file.name,
        fileData: base64,
        mimeType: file.type,
        fileSizeBytes: file.size,
        displayOrder: categoryPhotos.length,
      });
      e.currentTarget.reset();
    };
    reader.readAsDataURL(file);
  };

  if (user?.role !== "admin") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-slate-600">Acesso negado</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation("/")}
              className="gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </Button>
            <h1 className="text-2xl font-bold text-slate-900">Painel Administrativo</h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="flex gap-4 mb-8 border-b border-slate-200">
          <button
            onClick={() => setActiveTab("categories")}
            className={`px-4 py-2 font-medium border-b-2 transition-colors ${
              activeTab === "categories"
                ? "border-amber-500 text-amber-600"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            Categorias
          </button>
          <button
            onClick={() => setActiveTab("photos")}
            className={`px-4 py-2 font-medium border-b-2 transition-colors ${
              activeTab === "photos"
                ? "border-amber-500 text-amber-600"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            Fotos
          </button>
        </div>

        {/* Categories Tab */}
        {activeTab === "categories" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-900">Gerenciar Categorias</h2>
              <Dialog>
                <DialogTrigger asChild>
                  <Button className="gap-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-900">
                    <Plus className="w-4 h-4" />
                    Nova Categoria
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Criar Nova Categoria</DialogTitle>
                    <DialogDescription>
                      Adicione uma nova categoria ao catálogo
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleCreateCategory} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-900 mb-1">
                        Nome
                      </label>
                      <Input
                        name="name"
                        placeholder="Ex: Camisetas"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-900 mb-1">
                        Descrição
                      </label>
                      <Textarea
                        name="description"
                        placeholder="Descrição da categoria"
                      />
                    </div>
                    <Button
                      type="submit"
                      className="w-full bg-gradient-to-r from-amber-400 to-amber-500 text-slate-900"
                      disabled={createCategoryMutation.isPending}
                    >
                      Criar Categoria
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map(category => (
                <Card key={category.id} className="p-4 border-0 bg-white">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-slate-900">{category.name}</h3>
                    <div className="flex gap-1">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-blue-600 hover:text-blue-700"
                          >
                            ✎
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Renomear Categoria</DialogTitle>
                            <DialogDescription>
                              Altere o nome da categoria
                            </DialogDescription>
                          </DialogHeader>
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const newName = (e.currentTarget.elements.namedItem("newName") as HTMLInputElement).value;
                              if (newName) {
                                const slug = newName
                                  .toLowerCase()
                                  .trim()
                                  .replace(/\s+/g, "-")
                                  .replace(/[^a-z0-9-]/g, "");
                                createCategoryMutation.mutate({
                                  name: newName,
                                  slug,
                                  description: category.description || undefined,
                                  displayOrder: category.displayOrder,
                                });
                              }
                            }}
                            className="space-y-4"
                          >
                            <Input
                              name="newName"
                              defaultValue={category.name}
                              placeholder="Novo nome"
                              required
                            />
                            <Button
                              type="submit"
                              className="w-full bg-gradient-to-r from-blue-400 to-blue-500 text-white"
                            >
                              Renomear
                            </Button>
                          </form>
                        </DialogContent>
                      </Dialog>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteCategoryMutation.mutate({ id: category.id })}
                        disabled={deleteCategoryMutation.isPending}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 mb-2">{category.description}</p>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Photos Tab */}
        {activeTab === "photos" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Category Selector */}
              <div className="lg:col-span-1">
                <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200 sticky top-24">
                  <h3 className="text-lg font-bold text-slate-900 mb-4">Categorias</h3>
                  {categories.map(category => (
                    <button
                      key={category.id}
                      onClick={() => setSelectedCategory(category.id)}
                      className={`w-full text-left px-4 py-2 rounded-lg mb-2 transition-colors ${
                        selectedCategory === category.id
                          ? 'bg-amber-100 text-amber-900 font-medium'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Photos List */}
              <div className="lg:col-span-3">
                {selectedCategory ? (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h2 className="text-xl font-bold text-slate-900">
                        Fotos da Categoria
                      </h2>
                      <div className="flex gap-2">
                        <Button
                          onClick={async () => {
                            if (categoryPhotos.length === 0) {
                              toast.error("Nenhuma foto para baixar");
                              return;
                            }
                            // Importar JSZip dinamicamente
                            const JSZip = (await import("jszip")).default;
                            const zip = new JSZip();
                            let downloadedCount = 0;

                            for (const photo of categoryPhotos) {
                              try {
                                const response = await fetch(photo.fileUrl);
                                const blob = await response.blob();
                                const filename = photo.fileName || `foto-${photo.id}.jpg`;
                                zip.file(filename, blob);
                                downloadedCount++;
                              } catch (error) {
                                console.error(`Erro ao baixar ${photo.fileName}:`, error);
                              }
                            }

                            if (downloadedCount > 0) {
                              const content = await zip.generateAsync({ type: "blob" });
                              const url = URL.createObjectURL(content);
                              const a = document.createElement("a");
                              a.href = url;
                              a.download = `categoria-${selectedCategory}-fotos.zip`;
                              document.body.appendChild(a);
                              a.click();
                              document.body.removeChild(a);
                              URL.revokeObjectURL(url);
                              toast.success(`${downloadedCount} foto(s) baixada(s)`);
                            } else {
                              toast.error("Erro ao baixar fotos");
                            }
                          }}
                          className="gap-2 bg-gradient-to-r from-green-400 to-green-500 hover:from-green-500 hover:to-green-600 text-white"
                        >
                          <Upload className="w-4 h-4 rotate-180" />
                          Baixar Tudo
                        </Button>
                        <Button
                          onClick={() => setIsBulkUploadOpen(true)}
                          className="gap-2 bg-gradient-to-r from-blue-400 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white"
                        >
                          <Upload className="w-4 h-4" />
                          Enviar Múltiplas
                        </Button>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button className="gap-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-900">
                              <Upload className="w-4 h-4" />
                              Enviar Foto
                            </Button>
                          </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Enviar Nova Foto</DialogTitle>
                            <DialogDescription>
                              Adicione uma foto à categoria selecionada
                            </DialogDescription>
                          </DialogHeader>
                          <form onSubmit={handleUploadPhoto} className="space-y-4">
                            <div>
                              <label className="block text-sm font-medium text-slate-900 mb-1">
                                Título
                              </label>
                              <Input
                                name="title"
                                placeholder="Ex: Camiseta Verão 2024"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-slate-900 mb-1">
                                Descrição
                              </label>
                              <Textarea
                                name="description"
                                placeholder="Descrição da foto"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-slate-900 mb-1">
                                Arquivo
                              </label>
                              <Input
                                name="file"
                                type="file"
                                accept="image/*"
                                required
                              />
                            </div>
                            <Button
                              type="submit"
                              className="w-full bg-gradient-to-r from-amber-400 to-amber-500 text-slate-900"
                              disabled={uploadPhotoMutation.isPending}
                            >
                              Enviar Foto
                            </Button>
                          </form>
                        </DialogContent>
                      </Dialog>
                      </div>
                    </div>

                    {categoryPhotos.length === 0 ? (
                      <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                        <ImageIcon className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                        <p className="text-slate-600">Nenhuma foto nesta categoria</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {categoryPhotos.map(photo => (
                          <Card key={photo.id} className="overflow-hidden border-0 bg-white hover:shadow-lg transition-shadow group">
                            <div className="w-full bg-slate-100 flex items-center justify-center overflow-hidden" style={{ aspectRatio: '1' }}>
                              <img
                                src={photo.fileUrl}
                                alt={photo.title}
                                className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                              />
                            </div>
                            <div className="p-3">
                              <h4 className="font-semibold text-slate-900 text-sm mb-1">
                                {photo.title}
                              </h4>
                              <p className="text-xs text-slate-600 line-clamp-2 mb-3">
                                {photo.description}
                              </p>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => deletePhotoMutation.mutate({ id: photo.id })}
                                disabled={deletePhotoMutation.isPending}
                                className="w-full text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Deletar
                              </Button>
                            </div>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                    <p className="text-slate-600">Selecione uma categoria para gerenciar fotos</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Bulk Upload Dialog */}
        {selectedCategory && (
          <BulkUploadDialog
            isOpen={isBulkUploadOpen}
            onClose={() => setIsBulkUploadOpen(false)}
            categoryId={selectedCategory}
            onUploadSuccess={handleBulkUploadSuccess}
            onUpload={handleBulkUpload}
          />
        )}
      </main>
    </div>
  );
}

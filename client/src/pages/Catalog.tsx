import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { useEffect, useState } from "react";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Download, LogOut, Settings, ImageIcon } from "lucide-react";
import { toast } from "sonner";
import JSZip from "jszip";
import PhotoModal from "@/components/PhotoModal";

export default function Catalog() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedPhotos, setSelectedPhotos] = useState<Set<number>>(new Set());
  const [isDownloading, setIsDownloading] = useState(false);
  const [selectedPhotoForModal, setSelectedPhotoForModal] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'name-asc' | 'name-desc' | 'date-asc' | 'date-desc'>('name-asc');
  const [searchQuery, setSearchQuery] = useState<string>('')

  // Fetch categories and photos - always enabled for public access
  const categoriesQuery = trpc.categories.list.useQuery();
  const photosQuery = trpc.photos.listAll.useQuery();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
      </div>
    );
  }

  const categories = categoriesQuery.data || [];
  const allPhotos = photosQuery.data || [];
  
  // Filter photos by selected category
  let filteredPhotos = selectedCategory 
    ? allPhotos.filter(p => p.categoryId === selectedCategory)
    : allPhotos;

  // Sort photos based on selected sort option
  filteredPhotos = [...filteredPhotos].sort((a, b) => {
    switch (sortBy) {
      case 'name-asc':
        return a.title.localeCompare(b.title);
      case 'name-desc':
        return b.title.localeCompare(a.title);
      case 'date-asc':
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      case 'date-desc':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      default:
        return 0;
    }
  })

  const handleSelectPhoto = (photoId: number) => {
    const newSelected = new Set(selectedPhotos);
    if (newSelected.has(photoId)) {
      newSelected.delete(photoId);
    } else {
      newSelected.add(photoId);
    }
    setSelectedPhotos(newSelected);
  };

  const handleDownloadSingle = async (photo: any) => {
    try {
      const response = await fetch(photo.fileUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = photo.title;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Erro ao baixar a foto");
    }
  };

  const handleDownloadMultiple = async () => {
    setIsDownloading(true);
    try {
      const zip = new JSZip();
      const photosToDownload = allPhotos.filter(p => selectedPhotos.has(p.id));
      
      for (const photo of photosToDownload) {
        const response = await fetch(photo.fileUrl);
        const blob = await response.blob();
        const fileName = photo.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        zip.file(`${fileName}.jpg`, blob);
      }
      
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'fotos.zip';
      a.click();
      URL.revokeObjectURL(url);
      
      toast.success(`${selectedPhotos.size} foto(s) baixada(s) com sucesso!`);
      setSelectedPhotos(new Set());
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Erro ao baixar as fotos");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadAll = async () => {
    setIsDownloading(true);
    try {
      const zip = new JSZip();
      
      for (const photo of filteredPhotos) {
        const response = await fetch(photo.fileUrl);
        const blob = await response.blob();
        const fileName = photo.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        zip.file(`${fileName}.jpg`, blob);
      }
      
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      const categoryName = selectedCategory 
        ? categories.find(c => c.id === selectedCategory)?.name || 'fotos' 
        : 'todas-as-fotos';
      a.download = `${categoryName}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      
      toast.success('Todas as fotos foram baixadas!');
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Erro ao baixar as fotos");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-amber-400 to-amber-500 p-2 rounded-lg">
              <ImageIcon className="w-6 h-6 text-slate-900" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Catálogo de Fotos</h1>
              <p className="text-sm text-slate-600">Acesso exclusivo para lojistas</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-slate-900">{user?.name}</p>
              <p className="text-xs text-slate-600">{user?.email}</p>
            </div>
            
            {user?.role === 'admin' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLocation("/admin")}
                className="gap-2"
              >
                <Settings className="w-4 h-4" />
                Admin
              </Button>
            )}

            {isAuthenticated && (
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await logout();
                  setLocation("/login");
                }}
                className="gap-2"
              >
                <LogOut className="w-4 h-4" />
                Sair
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Sidebar + Content */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <aside className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200 sticky top-24">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Categorias</h2>
              
              <button
                onClick={() => setSelectedCategory(null)}
                className={`w-full text-left px-4 py-2 rounded-lg mb-2 transition-colors ${
                  selectedCategory === null
                    ? 'bg-amber-100 text-amber-900 font-medium'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                Todas as fotos ({allPhotos.length})
              </button>

              {categories.map(category => {
                const count = allPhotos.filter(p => p.categoryId === category.id).length;
                return (
                  <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    className={`w-full text-left px-4 py-2 rounded-lg mb-2 transition-colors ${
                      selectedCategory === category.id
                        ? 'bg-amber-100 text-amber-900 font-medium'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {category.name} ({count})
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Photos Grid */}
          <div className="lg:col-span-3">
            {/* Action Bar */}
            {/* Sort Selector */}
            {filteredPhotos.length > 0 && (
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-900 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="name-asc">Nome (A-Z)</option>
                <option value="name-desc">Nome (Z-A)</option>
                <option value="date-desc">Mais Recentes</option>
                <option value="date-asc">Mais Antigos</option>
              </select>
            )}
            <div className="mb-6 flex gap-3 flex-wrap">
              {/* Selection Bar */}
              {selectedPhotos.size > 0 && (
                <div className="flex-1 min-w-64 bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-900">
                    {selectedPhotos.size} foto(s) selecionada(s)
                  </p>
                  <Button
                    onClick={handleDownloadMultiple}
                    disabled={isDownloading}
                    className="gap-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-900"
                  >
                    <Download className="w-4 h-4" />
                    Baixar em lote
                  </Button>
                </div>
              )}

              {/* Download All Button */}
              {filteredPhotos.length > 0 && (
                <Button
                  onClick={handleDownloadAll}
                  disabled={isDownloading}
                  className="gap-2 bg-gradient-to-r from-green-400 to-green-500 hover:from-green-500 hover:to-green-600 text-white"
                >
                  <Download className="w-4 h-4" />
                  Baixar Tudo
                </Button>
              )}
            </div>

            {/* Photos Grid */}
            {filteredPhotos.length === 0 ? (
              <div className="text-center py-12">
                <ImageIcon className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Nenhuma foto encontrada nesta categoria</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPhotos.map(photo => (
                  <Card
                    key={photo.id}
                    className="overflow-hidden hover:shadow-lg transition-shadow border-0 bg-white cursor-pointer group"
                  >
                    <div 
                      className="relative"
                      onClick={() => {
                        setSelectedPhotoForModal(photo);
                        setIsModalOpen(true);
                      }}
                    >
                      <div className="w-full bg-slate-100 flex items-center justify-center overflow-hidden" style={{ aspectRatio: '1' }}>
                        <img
                          src={photo.fileUrl}
                          alt={photo.title}
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                        />
                      </div>
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadSingle(photo);
                          }}
                          disabled={isDownloading}
                          className="opacity-0 group-hover:opacity-100 transition-opacity bg-white text-slate-900 p-2 rounded-lg hover:bg-amber-400 shadow-lg"
                          title="Baixar foto"
                        >
                          <Download className="w-5 h-5" />
                        </button>
                      </div>
                      <div className="absolute top-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Checkbox
                          checked={selectedPhotos.has(photo.id)}
                          onCheckedChange={() => handleSelectPhoto(photo.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="border-2 border-white"
                        />
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-slate-900 mb-1">{photo.title}</h3>
                      {photo.description && (
                        <p className="text-sm text-slate-600 line-clamp-2">{photo.description}</p>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Photo Modal */}
      <PhotoModal
        photo={selectedPhotoForModal}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onDownload={() => {
          if (selectedPhotoForModal) {
            handleDownloadSingle(selectedPhotoForModal);
          }
        }}
      />
    </div>
  );
}

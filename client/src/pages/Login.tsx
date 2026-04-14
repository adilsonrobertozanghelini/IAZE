import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import { useLocation } from "wouter";
import { getLoginUrl } from "@/const";
import { ImageIcon } from "lucide-react";

export default function Login() {
  const { isAuthenticated, loading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      setLocation("/");
    }
  }, [loading, isAuthenticated, setLocation]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-400"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="bg-gradient-to-br from-amber-400 to-amber-500 p-4 rounded-2xl shadow-2xl">
              <ImageIcon className="w-8 h-8 text-slate-900" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">
            Catálogo de Fotos
          </h1>
          <p className="text-slate-400 text-lg">
            Acesso exclusivo para lojistas
          </p>
        </div>

        {/* Card */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 shadow-2xl backdrop-blur-sm">
          <div className="mb-8">
            <p className="text-slate-300 text-center mb-6">
              Faça login com sua conta para acessar o catálogo completo de fotos e realizar downloads.
            </p>
          </div>

          <Button
            onClick={() => {
              window.location.href = getLoginUrl("/");
            }}
            className="w-full bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-900 font-semibold py-3 rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            Entrar com Manus
          </Button>

          <div className="mt-6 pt-6 border-t border-slate-700">
            <p className="text-slate-500 text-sm text-center">
              Você será redirecionado para a página de autenticação segura.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center">
          <p className="text-slate-500 text-sm">
            Plataforma de catálogo digital premium
          </p>
        </div>
      </div>
    </div>
  );
}

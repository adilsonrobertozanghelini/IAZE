# Catálogo de Fotos para Lojistas - TODO

## Fase 1: Arquitetura e Schema
- [x] Definir schema do banco de dados (categorias, fotos, usuários)
- [x] Executar migrações SQL
- [x] Configurar helpers de banco de dados

## Fase 2: Backend
- [x] Implementar autenticação e controle de acesso (admin vs lojista)
- [x] Criar procedimento de upload de fotos (admin only)
- [x] Criar procedimento de listagem de fotos com filtro por categoria
- [x] Criar procedimento de download de fotos individuais
- [x] Criar procedimento de download em lote (ZIP)
- [x] Criar procedimento de gerenciamento de categorias (admin only)
- [x] Criar procedimento de exclusão de fotos (admin only)
- [x] Implementar testes unitários para procedimentos críticos

## Fase 3: Frontend
- [x] Definir paleta de cores e tipografia elegante
- [x] Criar layout base com navegação
- [x] Implementar página de login
- [x] Implementar página de catálogo com grade de fotos
- [x] Implementar filtro por categoria
- [x] Implementar funcionalidade de seleção múltipla de fotos
- [x] Implementar download de fotos individuais
- [x] Implementar download em lote (ZIP)
- [x] Criar painel administrativo
- [x] Implementar página de upload de fotos (admin)
- [x] Implementar página de gerenciamento de categorias (admin)
- [x] Implementar página de gerenciamento de fotos (admin)
- [x] Adicionar logout

## Fase 4: Testes e Entrega
- [x] Testar fluxo de login
- [x] Testar upload de fotos (admin)
- [x] Testar visualização de catálogo (lojista)
- [x] Testar download individual
- [x] Testar download em lote
- [x] Testar controle de acesso (restrições de admin/lojista)
- [x] Testar responsividade do design
- [x] Validar performance e otimizações
- [x] Criar checkpoint final


## Melhorias Solicitadas
- [x] Criar modal para visualizar fotos em tamanho grande
- [x] Melhorar miniaturas para exibir imagem completa sem cortes
- [x] Testar visualização de fotos no catálogo e admin


## Upload em Lote
- [x] Criar componente de upload múltiplo de fotos
- [x] Implementar título automático baseado no nome do arquivo
- [x] Remover campo de descrição obrigatória
- [x] Testar upload em lote no painel admin


## Melhorias Solicitadas - Categorias e Download
- [x] Remover campo slug do formulário de criação de categoria
- [x] Gerar slug automaticamente a partir do nome da categoria
- [x] Implementar funcionalidade de renomear categoria
- [x] Criar botão de download em lote de todas as fotos da categoria
- [x] Testar todas as novas funcionalidades


## Limpeza e Exclusão em Cascata
- [x] Limpar banco de dados (remover todas as categorias e fotos)
- [x] Implementar exclusão em cascata de fotos ao deletar categoria
- [x] Testar exclusão em cascata


## Últimas Correções
- [x] Deletar todas as fotos do banco de dados
- [x] Adicionar botão "Baixar Tudo" para visitantes públicos
- [x] Fornecer link público para compartilhar catálogo


## Ordenação de Fotos
- [x] Adicionar seletor de ordenação (alfabética A-Z/Z-A, data)
- [x] Implementar lógica de ordenação no frontend
- [x] Testar ordenação em diferentes categorias


## Busca por Referência
- [ ] Adicionar campo de busca no catálogo
- [ ] Implementar filtro por referência (título)
- [ ] Testar busca em diferentes categorias

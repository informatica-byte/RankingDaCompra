# Publicação gratuita por GitHub App

O Worker aceita somente o administrador Firebase já autorizado, na origem fixa do site, e solicita a publicação existente na main com preservação de preços. O App deve ser privado, instalado somente em informatica-byte/RankingDaCompra, com Actions leitura/gravação e Metadata leitura. Não precisa de Contents, permissões de conta, webhooks, OAuth, banco ou cron.

Configure no Worker existente, sem mudar do plano Workers Free:

- GITHUB_APP_ID: Client ID (recomendado pelo GitHub) ou App ID.
- GITHUB_APP_INSTALLATION_ID: identificador numérico da instalação restrita ao repositório.
- GITHUB_APP_PRIVATE_KEY: Secret contendo a chave PEM gerada pelo próprio usuário no GitHub. Aceita RSA PKCS#1 e PKCS#8. Nunca colocar a chave em Git, chat, frontend ou logs.

Cada publicação autenticada gera uma credencial de instalação temporária, limitada no pedido ao repositório de ID 1300821562 e Actions write. A criação acontece sob demanda; não depende de renovação mensal de token pessoal. A chave continua válida até ser revogada. Não há garantia contra revogação, suspensão da instalação ou mudanças futuras nas plataformas.

Migração: mantenha a credencial anterior enquanto prepara o App. Implante o Worker compatível antes de cadastrar as três variáveis do App juntas. Na presença de qualquer variável do App, o Worker exige a configuração válida e falha sem recorrer ao token pessoal. Valide o botão nos dois painéis, sem editar a seleção existente, e confira o fluxo e Pages. Após validar, o segredo GITHUB_PUBLISH_TOKEN deixa de ser necessário e pode ser removido; o usuário pode revogar o token pessoal no GitHub.

A chave privada e os tokens temporários ficam somente no servidor. O navegador continua enviando apenas a credencial Firebase da sessão atual. Nenhuma configuração Firebase, seleção, produto ou link de afiliado é modificada por esta migração. As cotas gratuitas continuam aplicáveis; não ativar planos pagos.

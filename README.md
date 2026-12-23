# JB Cinema Studio

Projeto independente para criar e organizar projetos audiovisuais, personagens com fotografias de referência, cenários, roteiros, cenas, vozes e vídeos por meio da Kie.ai. O FFmpeg reúne clipes arquivados em um MP4 final. Todos os pedidos pagos exigem aprovação manual com uma senha específica e são sujeitos a um limite diário de créditos do estúdio.

## Requisitos

- Docker e Docker Compose, ou EasyPanel com build de Dockerfile.
- Domínio HTTPS apontado para o serviço; porta interna 3000.
- Volume persistente montado em `/data`, com espaço para banco, fotos, clipes e filmes.
- Conta e chave API da Kie.ai. A assinatura do ChatGPT não fornece créditos para essa API.
- FFmpeg e FFprobe já estão incluídos na imagem Docker.

## EasyPanel

1. Envie este projeto para um repositório Git **privado**. Não suba arquivos `.env`, banco ou mídia.
2. Crie um projeto e um serviço de aplicação usando o repositório e o Dockerfile da raiz. Configure a porta interna `3000` e um domínio com HTTPS.
3. Em *Mounts/Volumes*, crie armazenamento persistente montado em `/data`. Nunca remova o volume durante atualização.
4. Em *Environment*, configure:
   - `STUDIO_ADMIN_PASSWORD`: senha de acesso de pelo menos 12 caracteres, diferente da senha de aprovação.
   - `STUDIO_VAULT_KEY`: exatamente 64 caracteres hexadecimais aleatórios. Gere localmente com `openssl rand -hex 32` e guarde em gerenciador de senhas.
   - `COOKIE_SECURE=true` (padrão para HTTPS).
   - Opcional: `PORT=3000` e `DATA_DIR=/data`.
5. Faça o deploy. Acesse pelo domínio HTTPS e entre com a senha de acesso. No topo do estúdio, conecte a chave Kie.ai, crie uma senha de aprovação de no mínimo 12 caracteres e estabeleça um limite diário.
6. Teste uma geração de baixo custo somente após revisar seu orçamento e confirmar a aprovação na tela privada. Cada geração é autorizada separadamente.

**Guarde o volume e a chave `STUDIO_VAULT_KEY` juntos.** Sem a chave original, a credencial Kie.ai armazenada não pode ser recuperada. Alterar a chave invalida sessões e exige reconfigurar a integração. Não cole senhas em conversas, tickets, arquivos versionados ou prints. O limite diário é baseado em UTC e se aplica apenas a pedidos feitos por esta instalação, não ao total da conta Kie.ai.

## Docker Compose local

```bash
cp .env.example .env
openssl rand -hex 32
# Edite .env e substitua os dois valores por segredos seus.
# Só em localhost sem HTTPS, defina COOKIE_SECURE=false.
docker compose up -d --build
```

Acesse `http://localhost:3000` para teste local. Em produção use HTTPS, `COOKIE_SECURE=true` e firewall adequado. Verifique `docker compose logs -f` e `GET /health` para saúde do serviço.

## Produção de um filme

1. Crie um projeto, escolha **Filme realista** ou outro estilo, proporção e duração.
2. Crie personagens. Para uma pessoa real, use fotografias nítidas de frente, 45 graus, perfil e corpo inteiro, com autorização da pessoa. Em cada personagem, escolha **Fotos de referência** e envie as fotos. Também é possível reutilizar um personagem cadastrado em outro projeto.
3. No personagem, abra **Estúdio visual** e escolha **Gerar 3 opções**. O orçamento total é apresentado, e cada uma das três gerações precisa ser revista e autorizada individualmente. Ao concluir, clique em **Atualizar versões** e escolha a favorita como principal. Salve as mídias para não depender da validade dos links do provedor.
4. Na versão escolhida, use **Ajustar escolhida** para descrever uma mudança ou **Gerar ficha visual** para preparar corpo inteiro, perfil e expressão. As três imagens da ficha também exigem aprovação individual. Concluídas, aprove as referências que deseja usar nas cenas; é possível refazer cada uma. A referência principal e até três imagens da ficha aprovadas são usadas quando disponíveis. Se trocar a versão principal, referências da versão anterior deixam de ser usadas automaticamente.
5. Crie cenários, escreva ou cole o roteiro e adicione cenas, duração e diálogos. O botão de diretor criativo permite copiar um briefing para o ChatGPT; a instalação independente pode se conectar a um GPT personalizado usando Actions, conforme abaixo.
6. Gere referências e vídeos a partir de cada cena, escolhendo um modelo. Um orçamento será preparado sem cobrança; revise modelo, duração, referências e preço atual antes de autorizar com senha. Imagens locais de referência são enviadas ao fornecedor apenas durante a aprovação do pedido que as usar. Para voz separada, gere o áudio por cena; as vozes oferecidas são vozes prontas, não clonagem da voz da pessoa.
7. Em **Gerações**, atualize os pedidos, aguarde a conclusão e clique em **Salvar mídia**. É necessário salvar todos os clipes antes da montagem. Alternativamente, importe um MP4 próprio em cada cena, na tela de produção.
8. No **Editor**, escolha **Montar filme MP4**. A montagem segue a ordem do storyboard, normaliza proporção e quadros, e preserva o áudio original dos clipes por padrão. Se selecionar voz salva por cena, ela substitui o áudio do clipe onde houver áudio salvo; onde não houver, o áudio do clipe é mantido. O link de download aparece ao concluir e os MP4s concluídos continuam disponíveis no Editor. A aba deve permanecer aberta para acompanhar o andamento.

Fotos são referências multimodais e não treinamento ou garantia de identidade: a semelhança, sincronização labial, duração e capacidade de usar pessoas reais dependem do modelo, das regras do fornecedor e da qualidade das fotos. Escolha corretamente a cena e revise os resultados. Gerações podem falhar ou produzir conteúdo inesperado. Consulte os termos do fornecedor antes de usar fotos de terceiros.

## Conectar um GPT personalizado via Actions

A disponibilidade de criação de GPTs e Actions depende da sua conta e das configurações do ChatGPT. A instalação independente não se conecta ao aplicativo do Site anterior automaticamente.

1. Configure no EasyPanel `PUBLIC_URL=https://seu-dominio` (sem caminho final) e `STUDIO_ACTIONS_TOKEN` com um segredo aleatório de pelo menos 32 caracteres. Gere, por exemplo, com `openssl rand -hex 32` e mantenha em sigilo. Reinicie o serviço.
2. No editor de GPT personalizado, adicione uma Action e importe o esquema em `https://seu-dominio/actions/openapi.json`. Em autenticação, escolha API Key, tipo Bearer, e informe o valor de `STUDIO_ACTIONS_TOKEN` no campo de configuração da Action, não em uma conversa.
3. Nas instruções do GPT, oriente a consultar o projeto antes de alterar dados, criar cenas e roteiros e preparar orçamentos. O orçamento retorna um link de aprovação que exige acesso ao site e a senha específica de aprovação. A Action não envia gerações pagas nem recebe sua chave Kie.ai.
4. Teste primeiro listando projetos e lendo um projeto; depois prepare um orçamento sem aprová-lo. O ChatGPT pode exigir confirmação para executar ações, dependendo da configuração.

Quem possuir o token da Action pode alterar projetos e ler seus conteúdos. Para revogá-lo, troque `STUDIO_ACTIONS_TOKEN` no EasyPanel e na configuração do GPT; isso não muda a senha de acesso nem a chave da Kie.ai. Não compartilhe o GPT com terceiros sem entender que a Action usa o acesso desta instalação.

## Custos

Conversão exibida: 1 crédito ≈ US$ 0,005. Custos por modelo e duração são estimativas configuradas no código, sujeitos a alterações do fornecedor; confira no painel da Kie.ai antes de aprovar. O saldo é obtido pela API da Kie.ai. Se o resultado de envio for incerto, consulte o painel da Kie.ai antes de tentar novamente, pois pode ter havido cobrança. Não há reenvio automático de pedidos pagos.

## Dados e backups

O banco SQLite e as mídias residem em `/data`. Faça backup consistente do volume e da chave do cofre. Pare o serviço ou use um método de backup consistente para SQLite, que inclui os arquivos WAL; copie o volume inteiro. Teste a restauração em ambiente separado. O backup não está automatizado. Arquivos exportados podem consumir bastante espaço; monitore disco e faça limpeza controlada. Não exclua arquivos diretamente enquanto o serviço estiver em uso.

A versão que rodava em `chatgpt.site` usa armazenamento próprio. Esta instalação é independente: projetos e mídias não são migrados automaticamente, e a chave Kie.ai precisa ser cadastrada novamente. Na versão anterior, abra o projeto e exporte o JSON; nesta instalação, use **Meus projetos → Importar JSON**. Esse arquivo não inclui fotos, clipes ou credenciais, que devem ser adicionados novamente.

## Limitações atuais antes de disponibilizar ao público

- Instalação privada para um administrador. Não há múltiplas contas, recuperação de senha, planos, cobranças de clientes, papéis, moderação ou painel comercial.
- O conector do Site original não é automaticamente ligado à instalação Docker. A integração com um GPT personalizado requer configuração manual da Action e a disponibilidade do recurso na conta. O endpoint MCP incluído depende da sessão web e não é um conector OAuth público.
- Não há clonagem de voz; a prévia de voz do navegador é demonstrativa. A seleção das vozes de geração é limitada às opções implementadas.
- Exportações são processadas uma por vez, e o acompanhamento da fila fica em memória: se o contêiner reiniciar durante a renderização, faça a montagem novamente. MP4s concluídos permanecem no volume.
- Não existe uma biblioteca central administrável independente: reutilizar um personagem copia os dados para outro projeto e compartilha as referências existentes por identificador. Mudanças no texto não se propagam entre projetos.
- Upload de referência aceita PNG/JPEG/WebP até 8 MB cada; clipe próprio, MP4 até 60 MB. Não há ferramenta de recorte ou edição quadro a quadro, trilha musical ou legendas queimadas.
- Os vídeos e áudios gerados devem ser arquivados antes da montagem. O fornecedor pode expirar links de mídia.
- Sem teste real de geração paga, a compatibilidade efetiva e as políticas para referências humanas precisam ser confirmadas com uma geração autorizada. O comportamento do fornecedor pode mudar.
- Implementação com Node 24 e SQLite (API `node:sqlite` ainda pode emitir aviso experimental). Foi pensada para uma única instância. Não rode várias réplicas usando o mesmo volume SQLite.

## Estrutura

- `web/`: interface web.
- `worker/`: regras de projeto, controle de custos, Kie.ai e aprovação.
- `server/`: servidor Node, autenticação, persistência SQLite e montagem com FFmpeg.
- `drizzle/`: esquema inicial do banco.
- `tests/`: verificações locais que não fazem chamadas pagas.
- `Dockerfile` e `compose.yaml`: implantação.

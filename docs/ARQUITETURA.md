# Guia técnico para a equipe

## Visão geral

A interface em `web/` é servida pelo processo Node em `server/index.mjs`. Ele autentica uma conta administrativa usando cookie de sessão e encaminha chamadas autenticadas para as regras em `worker/index.js`. Uma camada de compatibilidade implementa a interface D1 e de objetos usadas pelo código do protótipo anterior com SQLite e arquivos em disco. Dados ficam em `/data/studio.sqlite` e `/data/media/`; MP4s finais ficam em `/data/exports/`.

Existe uma única conta por instalação. Os IDs e arquivos são isolados do tráfego anônimo pela autenticação, não por um sistema multiusuário. O processo Node usa `node:sqlite` e não precisa instalar pacotes npm. O backend de FFmpeg invoca processos com arrays de argumentos, não comandos interpolados em shell.

## Fluxo de geração

1. `POST /api/quote`: verifica projeto e alvo, determina modelo, preço estimado e referências; grava pedido em estado `quote`. Não envia geração à Kie.ai.
2. `GET /approve/{id}`: mostra parâmetros e custo estimado; `POST` exige senha de aprovação e token temporário. A senha tem hash PBKDF2 e a chave Kie.ai é cifrada no banco com AES-GCM e a chave mestre do ambiente.
3. Antes do envio, o pedido é reservado atomicamente, com controle diário estimado e proteção contra nova aprovação. Referências arquivadas são enviadas ao serviço de upload da Kie.ai após aprovação. O pedido vai ao endpoint unificado de tarefas Kie.ai.
4. `POST /api/refresh`: consulta resultado; `POST /api/archive` salva mídia retornada. Falhas de envio com resultado desconhecido ficam `unknown`; não há repetição automática.

Os limites e modelos estão em `worker/index.js` no objeto `models`. Reveja contratos, valores e formatos nos documentos oficiais antes de alterar ou disponibilizar ao público: https://docs.kie.ai/market/muse/video-2-0 e https://docs.kie.ai/market/happywan/video. O preço é uma estimativa e não garante o teto efetivo cobrado pelo provedor. Personagens com versão principal usam a imagem selecionada e até três imagens de ficha aprovadas; sem seleção, usam até três imagens anteriores sem classificação. As tabelas `studio_character_refs` e `studio_character_primary` guardam a associação, a aprovação e a versão escolhida. A mudança de versão principal exclui automaticamente fichas feitas a partir de outra versão das próximas gerações.

## Montagem

`POST /api/render` valida sessão e token CSRF, lê a ordem das cenas do projeto e localiza o clipe bem-sucedido e arquivado mais recente de cada cena. Uma fila em memória aceita uma renderização por vez. Cada clipe é normalizado para H.264/AAC, 24 fps, com letterbox quando necessário, e concatenado sem reencodar novamente. Opcionalmente, a voz arquivada mais recente de uma cena substitui o áudio do seu clipe. Vídeos exportados são registrados em `studio_exports` e apresentados no Editor.

Se o processo cair durante a exportação, a montagem deve ser iniciada novamente. Uma implementação para múltiplos nós precisará de fila persistente, limites de tempo e tamanho configuráveis, storage compartilhado e worker separado. A solução atual serve a um único processo com volume persistente.

## Endpoints importantes

- `GET /health`: estado básico do processo, sem verificar disponibilidade da Kie.ai.
- `/login`: autenticação administrativa.
- `/api/bootstrap`, `/api/state`, `/api/jobs`, `/api/import`: estado e arquivos.
- `/api/setup`, `/api/balance`, `/api/quote`, `/api/refresh`, `/api/archive`: integração e aprovação.
- `/api/render`, `/api/render/{id}`, `/api/exports`, `/exports/{id}.mp4`: montagem e download.
- `/actions/openapi.json`, `/actions/{operation}`: integração opcional com GPT personalizado por Bearer token. As operações disponíveis não autorizam geração paga.

Chamadas de escrita pelo navegador exigem token CSRF e são protegidas por sessão e checagem de origem. O token de Actions é independente da sessão e concede às Actions acesso administrativo aos projetos. A implantação pressupõe que o proxy do EasyPanel termine HTTPS e encaminhe o host original.

## Testes e operação

Execute `npm test` em Node 24 com FFmpeg/FFprobe instalados. Os testes usam dados temporários, vídeos sintéticos e fornecedor simulado; não fazem geração paga. Eles cobrem login, bloqueio de origem indevida, importação de fotografias/clipes, orçamento com referências, autenticação por token e montagem com áudio. Uma instalação Docker, Actions com uma conta real do ChatGPT e o fluxo de geração real precisam de validação no ambiente final.

Para escalar além de um administrador, planeje migrações versionadas, autenticação por usuário, isolamento por organização, gestão de consentimento para imagem e voz, restrições e expiração de mídia, gestão de segredos, varredura de upload, auditoria, observabilidade, proteção contra abuso, pagamentos, termos e testes de segurança. O projeto entregue não implementa esse conjunto.

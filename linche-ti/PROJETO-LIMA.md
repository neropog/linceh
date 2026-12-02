# Projeto final de Linguagem de Marcação

O redesign da Linche TI apresenta serviços corporativos e reúne em um portal os chamados, os relatórios de erros, a escolha demonstrativa de plano e as notícias técnicas. O público são responsáveis por TI e pequenos negócios que precisam encontrar o serviço adequado e acompanhar solicitações.

[Site publicado](https://linceh.onrender.com/linche-ti/) · [Portal](https://linceh-portal.onrender.com/portal.php) · [Checklist da disciplina](https://checklistprojeto1.onrender.com/) · [Roteiro de apresentação](ROTEIRO-LIMA.md)

## Wireframe da adaptação

Esquema da organização usada para adaptar a entrega. A data de criação do wireframe original do projeto precisa de evidência própria.

```text
DESKTOP
┌────────────────────────────────────────────────────────────┐
│ Linche TI   Quem somos  Serviços ▾  Galeria   Área cliente │
├────────────────────────────────────────────────────────────┤
│ Apresentação e chamada de contato       Fotos do carrossel │
│ Quem somos → Serviços → Galeria                            │
│ Canais de atendimento                  Formulário .eml     │
│ Rodapé com links locais e canais oficiais                 │
└────────────────────────────────────────────────────────────┘

CELULAR                              GUIA DE SERVIÇOS
┌────────────────────────────┐       ┌──────────────────────────────┐
│ Marca          Área cliente│       │ Início   Comparar   Vídeo    │
│ Navegação · Serviços ▾     │       │ Tabela de serviços           │
│ Apresentação e carrossel   │       │ Vídeo com controles         │
│ Seções em uma coluna       │       │ Passos, glossário e download  │
│ Canais e formulário       │       └──────────────────────────────┘
└────────────────────────────┘
```

## Modelo de dados

Uma conta pode estar cadastrada sem nenhuma solicitação. Cada registro pertence a exatamente uma conta e é classificado como chamado de assistência ou relatório de erro. A exclusão de uma conta remove seus registros por integridade referencial.

```mermaid
erDiagram
    CLIENTES ||--o{ REGISTROS : abre
    CLIENTES {
        bigint id PK
        varchar nome
        varchar email UK
        varchar senha
        varchar plano
    }
    REGISTROS {
        bigint id PK
        bigint cliente FK
        varchar tipo
        varchar descricao
        varchar situacao
        timestamp criado
    }
```

- De cliente para registros: mínimo 0, máximo N.
- De registro para cliente: mínimo 1, máximo 1.
- O rascunho de contato é gerado na requisição e devolvido como arquivo. As notícias vêm de RSS e usam arquivos JSON como cache. Esses fluxos não gravam tabelas.

### Dicionário de dados

Os tipos principais correspondem ao [PostgreSQL publicado](banco-postgres.sql). Onde o [MariaDB local](banco.sql) diverge, a diferença está indicada. Todos os campos são obrigatórios no fluxo da aplicação.

| Tabela e campo | Tipo e tamanho | Nulo PostgreSQL / MariaDB | Padrão | Uso e regra |
| --- | --- | --- | --- | --- |
| `clientes.id` | BIGINT de 64 bits / INT UNSIGNED de 32 bits | Não / não | Identidade / AUTO_INCREMENT | PK da conta. Gerada pelo banco. |
| `clientes.nome` | VARCHAR(80) | Não / não | — | Nome de exibição. Campo `nome`, obrigatório, máximo de 80. |
| `clientes.email` | VARCHAR(254) | Não / não | — | Identificador de login. Campo `email`, tipo email e máximo de 254. |
| `clientes.senha` | VARCHAR(255) | Não / não | — | Hash criado no servidor. Campo `senha` exige ao menos 10 caracteres no cadastro e aceita até 72 bytes no servidor. |
| `clientes.plano` | VARCHAR(60) | Não / não | Sem plano selecionado | Escolha demonstrativa. Campo `plano` aceita as três opções disponibilizadas pela aplicação. |
| `registros.id` | BIGINT de 64 bits / INT UNSIGNED de 32 bits | Não / não | Identidade / AUTO_INCREMENT | PK da solicitação. O formulário de encerramento envia o identificador em `registro`. |
| `registros.cliente` | BIGINT de 64 bits / INT UNSIGNED de 32 bits | Não / não | — | FK para `clientes.id`, obtida pela sessão autenticada. |
| `registros.tipo` | VARCHAR(11) com CHECK / ENUM | Não / não | — | `assistencia` ou `erros`, conforme a aba. |
| `registros.descricao` | VARCHAR(1500) | Não / não | — | Texto da ocorrência. Campo `descricao`, obrigatório, máximo de 1.500. |
| `registros.situacao` | VARCHAR(9) com CHECK / ENUM | Não / não | Aberto | `Aberto` ou `Encerrado`. Atualizado em ação autenticada. |
| `registros.criado` | TIMESTAMP | Não / conforme o padrão TIMESTAMP da versão/configuração, sem NOT NULL explícito no DDL local | CURRENT_TIMESTAMP | Data e hora do registro, geradas pelo banco. |

O PostgreSQL aplica um índice único sobre `LOWER(email)`. O MariaDB usa `UNIQUE` com collation que ignora maiúsculas e minúsculas. A aplicação valida os valores de plano, vincula os registros à conta autenticada e usa consultas parametrizadas. A regra de telefone do formulário de contato tem a mesma estrutura no HTML e no PHP, com DDD e número residencial ou celular.

### Créditos do vídeo

O vídeo reúne fotografias do Pexels de [suporte em campo](https://www.pexels.com/photo/442150/), [corredor de servidores](https://www.pexels.com/photo/325229/) e [cabeamento de rede](https://www.pexels.com/photo/2881229/), usadas sob a [licença do Pexels](https://www.pexels.com/license/).

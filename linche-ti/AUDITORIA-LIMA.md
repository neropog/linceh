# Checklist do projeto final

Conferência dos 31 itens da [checklist LIMA](https://checklistprojeto1.onrender.com/) para o [site público](https://linceh.onrender.com/linche-ti/) e o [portal](https://linceh-portal.onrender.com/portal.php). O material da entrega inclui o [modelo de dados](PROJETO-LIMA.md) e o [roteiro visual](ROTEIRO-LIMA.md).

## Fase 1 · Planejamento, design e publicação

| Item | Evidência |
| --- | --- |
| 1. Wireframe | [Esquema de desktop, celular e guia](PROJETO-LIMA.md#wireframe-da-adaptação). A existência de um wireframe anterior ao início do projeto precisa de registro da época. |
| 2. Otimização de mídias | Fotos JPEG e marca PNG com dimensões declaradas nas imagens principais, carregamento tardio na galeria e recorte proporcional. Vídeo MP4 de aproximadamente 132 KiB e WebM de 151 KiB. |
| 3. Deploy e hospedagem | Site público e portal no Render, ligados à branch `main` do [GitHub](https://github.com/neropog/linceh). |

## Fase 2 · HTML5 e semântica

| Item | Evidência |
| --- | --- |
| 4. Head e metadados | DOCTYPE, idioma, charset, viewport, título e comentários de organização em `index.html` e `guia.html`. |
| 5. Tags semânticas | Cabeçalho, navegação, conteúdo principal, seções, artigos de serviços e rodapé na página inicial. |
| 6. Formatação textual | Hierarquia de títulos, parágrafos, ênfase forte na página inicial e ênfase no guia. |
| 7. Multimídia | Fotos com descrições alternativas, fundos CSS e vídeo em `guia.html` com controles e legendas descritivas. |
| 8. Âncora interna | Links do menu para `#sobre`, `#servicos` e `#galeria`, além de âncoras no guia. |
| 9. Páginas locais | Navegação de `index.html` para `guia.html` e link de volta. |
| 10. Página externa | Site oficial no rodapé abre outra aba com `target="_blank"` e `rel="noopener"`. |
| 11. Download | Link `download` para `guia-servicos.txt`. |
| 12. Listas variadas | Lista de navegação encadeada, listas ordenadas de passos e lista de definições no guia. |
| 13. Tabelas | Comparação de serviços com `caption`, `thead`, `tbody`, cabeçalhos identificados e célula `colspan="2"`. |
| 14. Campos e controles | Parcial. O contato usa POST com texto, área de texto, seleção, rádio e botão. O PHP prepara o rascunho `.eml`. As opções de escolha múltipla e envio de arquivo foram retiradas do formulário. |
| 15. Validação e Regex | `required`, `minlength`, `type` e `pattern` de telefone. O PHP valida os campos e o formato novamente. |

## Fase 3 · CSS3 e W3C

| Item | Evidência |
| --- | --- |
| 16. Seletores | Seletores de tag, classe, ID, universal e agrupamentos em `style.css` e folhas complementares. |
| 17. Identidade visual | Paleta da Linche TI, fontes locais, tema, alto contraste e estados de foco, passagem e ativação. |
| 18. Menus e submenus | Submenu Serviços acionável por toque e teclado. Escape fecha o submenu e restaura o foco. |
| 19. Box Model e posicionamento | Margens, bordas e espaçamentos, além de Grid, Flexbox e posicionamentos relativo, absoluto e fixo no site. |
| 20. Responsividade | Página inicial e guia verificados no Chrome a 1366, 768, 390 e 320 px. |
| 21. Validação W3C | `index.html` e `guia.html` com zero erros no [Nu HTML Checker](https://validator.w3.org/nu/). As folhas CSS passaram no [W3C CSS Validator](https://jigsaw.w3.org/css-validator/). |

## Fase 4 · Modelagem e documentação

| Item | Evidência |
| --- | --- |
| 22. DER | Diagrama conceitual e lógico de clientes e registros no [modelo de dados](PROJETO-LIMA.md#modelo-de-dados). |
| 23. Cardinalidades | Cliente com 0 a N registros. Registro com uma conta obrigatória. |
| 24. Chaves e integridade | PKs das duas entidades e FK `registros.cliente → clientes.id`, com integridade referencial. |
| 25. Dicionário | [Tabela de todos os campos](PROJETO-LIMA.md#dicionário-de-dados), com tipo, tamanho, nulidade, padrão e descrição. |
| 26. Restrições | Unicidade de e-mail, domínios de ocorrência, controles dos formulários e limites do banco explicados na documentação. |

## Fase 5 · Pitch e comunicação

| Item | Evidência |
| --- | --- |
| 27. Problema e proposta | O roteiro apresenta a dificuldade de achar o serviço correto, o público e a proposta do portal. |
| 28. Demonstração ao vivo | Fluxo de demonstração preparado e funcionalidades verificadas. A execução em sala depende da apresentação. |
| 29. Defesa técnica | Roteiro com HTML semântico, CSS, validação W3C, DER, chaves e dicionário de dados. A defesa oral acontece em sala. |
| 30. Material visual | [Roteiro visual](ROTEIRO-LIMA.md) com as telas e evidências a mostrar. |
| 31. Tempo e oratória | Roteiro de 4 minutos. A duração real e a oratória devem ser conferidas no ensaio e na apresentação. |

# Plano de desenvolvimento de janeiro de 2027

**ERP Social Luz da Esperança** · 31/12/2026 · Versão 2.1 · Execução e revisão em janeiro

> Versão em português do plano revisado. Consulte o [cronograma](./cronograma-desenvolvimento.md) e o [resumo das correções](./revisao.md).

- **Período planejado** — 1º a 31 de janeiro de 2027, com execução de 4 a 29 de janeiro.
- **Base técnica** — `develop` no commit [`c9f1a56`](https://github.com/luz-da-esperanca/ERP-luz/commit/c9f1a5679e80a3dff21cf1069717c541412852a7), com [todas as verificações de CI aprovadas](https://github.com/luz-da-esperanca/ERP-luz/actions/runs/52914464978).
- **Documentos substituídos** — `PLANO_DESENVOLVIMENTO_ATUALIZADO.md` e `CRONOGRAMA_DESENVOLVIMENTO_REVISADO.md`, ambos de 10/12/2026.
- **Referências principais** — [PRD](../../PRD-ERP-Luz-da-Esperanca-v1.1.md), [ERS](../../ERS%20%E2%80%94%20ERP%20Social%20Luz%20da%20Esperan%C3%A7a.md), [backlog geral](../../team-docs/Product-Backlog-ERP-Geral.md), [planejamento geral das sprints](../../team-docs/Sprint-Planning-ERP-Geral.md) e [decisões institucionais pendentes](../../contracts/pending-institutional-decisions.md).
- **Liderança** — Fabrício (`@Fabricio-Fontenele`) e Gabriel, o Biel (`@Gabriel-afk-9`). Ambos desenvolvem, revisam e coordenam.
- **Finalidade** — orientar a entrega técnica de janeiro. Continuam valendo os requisitos oficiais e os processos próprios de aceite institucional e autorização para produção.

## 1. Objetivo e ponto de partida

Este plano substitui o plano de recuperação de dezembro. A entrega ocorre em 29/01/2027, com contingência até 31/01/2027. A meta é demonstrar uma parte integrada e navegável do produto mínimo viável (MVP), usando exclusivamente dados sintéticos. A conclusão do ERP inteiro continua além desse prazo.

A equipe parte da situação verificada em `develop`.

- Os contratos comuns, o monólito executável, o ambiente compartilhado, as seis decisões de arquitetura (ADRs) e o glossário do domínio estão integrados.
- Controle de acesso e sessão (C-02), auditoria e confirmações de operação (C-03), cadastro de famílias, pessoas e vínculos (PB-03/PB-04), catálogo (G-01) e origens de estoque (G-02) estão integrados.
- PB-12 oferece a [API de institutos e projetos](../../../src/modules/activities/http/projects-routes.ts). A [navegação](../../../src/client/navigation/routes.ts) ainda não tem tela de gestão de projetos. Em PB-13, demonstrar como o operador seleciona um projeto existente.
- A primeira sprint e o ciclo 1 estão tecnicamente encerrados, com as evidências de revisão consolidadas em `develop`.
- A [issue #11](https://github.com/luz-da-esperanca/ERP-luz/issues/11) e a [PR #28](https://github.com/luz-da-esperanca/ERP-luz/pull/28) mantêm o C-01 formalmente aberto. Falta a revisão de Fabrício. A ratificação permanece pendente.
- As tarefas encerradas na S1 cobrem o primeiro ciclo. Ainda resta uma parcela significativa do projeto.

## 2. Meta de janeiro

Demonstrar, com dados sintéticos, um fluxo integrado que percorra as seguintes etapas.

1. Cadastro e busca → blocos permitidos da ficha social.
2. Atividades e participação → chamada → frequência e aptidão.
3. Atendimentos pontuais → estoque → entrega atômica → estorno.
4. Histórico e relatórios consolidados → ensaio operacional → demonstração.

A **demonstração final está prevista para 29/01/2027**. O registro da entrega deve indicar as verificações efetivamente executadas e os bloqueios ainda abertos.

A entrega não autoriza o uso em produção, a desativação do Bússola Social ou o uso de dados pessoais reais. As decisões institucionais seguem seus processos de aprovação.

## 3. Equipe e responsabilidades

Janeiro tem **seis desenvolvedores**. Fabrício trabalha com Gabriel (dev). Gabriel (Biel) trabalha com Erick, Felipe e Paulo. Os dois líderes desenvolvem, revisam PRs e coordenam a integração dentro das mesmas horas semanais. Esta escala e o [cronograma de janeiro](./cronograma-desenvolvimento.md) substituem a dedicação exclusiva à revisão, as atribuições e as datas do planejamento anterior. O backlog continua valendo para dependências e aceite.

| Desenvolvedor | Implementação em janeiro | Revisões previstas |
| --- | --- | --- |
| **Fabrício (líder)** | Chamada no celular (PB-15), correções, frequência, política e aptidão (PB-17 a PB-20). | PB-06, PB-13 e PB-14, PB-16, C-05, C-07 e C-08. |
| **Gabriel (Biel, líder)** | Atividades e participação (PB-13 e PB-14), presença fora da lista (PB-16), integração de aptidão e entregas (C-04), histórico consolidado (C-05). | PB-15, PB-17 a PB-20, G-12. |
| **Gabriel (dev)** | Busca e vínculos (PB-05 e PB-06), detalhes, versões e proteção da ficha (PB-09 a PB-11), listagens de aptidão (PB-21), histórico (PB-23), mapeamento e importação condicionada do Bússola (C-07 e C-08). | PB-07, G-04 e G-05, G-15, C-04. |
| **Erick** | Dados domiciliares e econômicos (PB-08), atendimentos (G-03), lotes e saldo (G-07), preparação e confirmação (G-10 e G-11), estorno (G-13). | PB-05, PB-21, G-08 e G-09, C-09. |
| **Felipe** | Numerações por pessoa (PB-07), inventário e transferências do Bazar (G-08 e G-09), transações e idempotência (G-11), relatórios de estoque e entregas (G-14), alcance (C-06). | PB-08, PB-23, G-03, G-06 e G-07, G-13. |
| **Paulo** | Visitas e correções (G-04 e G-05), entrada de estoque (G-06), exceções de entrega (G-12), histórico (G-15), operação (C-09). | PB-09 a PB-11, G-10 e G-11, G-14, C-06. |

Os dois líderes preparam as evidências de C-10 e coordenam a integração. Felipe revisa o conjunto de evidências.

### Revisão independente

Fabrício implementa PB-15 e Biel revisa. Biel implementa PB-16 e Fabrício revisa. Manter as PRs separadas. Definir um revisor independente antes de implementar. Se o revisor contribuir com a mudança, outro desenvolvedor sem participação assume a revisão. Isso também vale para o trabalho conjunto dos dois líderes, inclusive C-04.

### Formação dos novos integrantes

Carlos, Maira, Gessi, Andre e Brenda participam de uma trilha supervisionada de aprendizagem, qualidade e interface (QA/UI). Nesta etapa, ficam fora da capacidade de desenvolvimento.

- Conhecer o domínio e configurar o ambiente.
- Preparar roteiros com dados sintéticos e realizar testes exploratórios.
- Avaliar formulários, acessibilidade e usabilidade no celular.
- Coletar evidências e registrar problemas.
- Apoiar a documentação do usuário e o material de capacitação.

Eles não assumem sozinhos regras críticas de negócio, transações de entrega, autorização ou migrações. Também não ficam responsáveis por aprovações formais de PRs.

## 4. Escopo de janeiro

### MVP técnico integrado

| Frente | Itens previstos |
| --- | --- |
| Cadastro e histórico | PB-05, PB-06, PB-07 e PB-23. |
| Ficha social | PB-08, PB-09, PB-10 e PB-11. Os campos sensíveis permanecem desabilitados enquanto houver decisões pendentes. |
| Atividades, participação e chamada | PB-13, PB-14, PB-15, PB-16, PB-17 e PB-18. |
| Aptidão | PB-19, PB-20 e PB-21. |
| Atendimentos, estoque e entregas | G-03, G-04, G-05, G-06, G-07, G-08, G-09, G-10, G-11, G-12, G-13, G-14 e G-15. |
| Integração entre frentes | C-04, C-05, C-06, C-09 e preparação de C-10. |
| Mapeamento da migração | C-07. C-08 depende da disponibilidade de uma fonte autorizada. |

### Itens condicionados ou adiados

- Manter saúde, religião e demais campos sensíveis desabilitados até a aprovação das decisões aplicáveis.
- Manter a proibição de dados pessoais reais até a aprovação das decisões institucionais e de proteção de dados pertinentes à LGPD.
- Declarar a migração do Bússola concluída somente com fonte real, identificadores estáveis e conciliação dos dados. O ensaio sintético é insuficiente.
- F-R01 ainda exige conciliação de escopo conforme RF-CAD-07. Não há previsão de fusão automática de pessoas ou famílias.
- Os itens de reserva F-R02 a F-R06, G-R01 a G-R04, C-R01 e C-R02 ficam fora do compromisso de janeiro.
- A entrada em produção, a desativação do Bússola e o aceite institucional final seguem processos próprios.

### Fora do escopo

O PRD exclui doações financeiras e CRM, vendas comerciais e caixa do Bazar, Escola Espírita e prontuários clínicos.

## 5. Caminho crítico

O [cronograma, seção 9](./cronograma-desenvolvimento.md) detalha os pré-requisitos. Preparar interfaces e consultas com contratos acordados e verificar com os módulos integrados e dados sintéticos.

- **Chamada.** PB-15 libera PB-16 e PB-17 em paralelo. PB-17 alimenta frequência (PB-18) e aptidão (PB-20).
- **Entrega.** Biel coordena a [proposta de C-04](../../contracts/eligibility-and-delivery.md). Fabrício e Erick registram o acordo entre as frentes antes da integração. Validar com PB-20, G-11 e G-12.
- **Relatórios.** Ensaiar confirmação e estorno no início da semana 3. G-13 alimenta G-14 e G-15. Gabriel (dev) entrega PB-23 para Biel integrar com G-15 em C-05 antes de Felipe consolidar C-06.
- **Aceite.** Os dois líderes preparam as evidências de C-10. O aceite completo exige C-08 mesmo que a demonstração sintética ocorra com migração pendente.

## 6. Requisitos de engenharia

Toda mudança de comportamento segue o fluxo do repositório.

1. Escrever primeiro o teste de comportamento e confirmar que ele falha.
2. Implementar somente o necessário para o teste passar.
3. Refatorar preservando o comportamento.
4. Executar as suítes pertinentes de testes unitários, HTTP e de integração.
5. Manter os manipuladores do Fastify enxutos e as regras de negócio nas camadas internas.
6. Versionar cada mudança de esquema por meio de migrações do Prisma.
7. Aplicar autorização no servidor em toda operação protegida, inclusive buscas, relatórios e exportações.
8. Reutilizar os mecanismos de transação, auditoria e confirmação de operação nas gravações protegidas.
9. Impedir saldo negativo, operações atômicas parciais, confirmações duplicadas e sobrescrita silenciosa de dados.
10. Usar apenas dados sintéticos enquanto as decisões institucionais estiverem pendentes.

## 7. Critérios de conclusão de cada entrega

- A equipe demonstra o atendimento aos critérios de aceite dos itens afetados.
- Existem testes unitários e de integração pertinentes, todos aprovados.
- A checagem de tipos, o lint e o build passam.
- A PR segue o Git Flow e tem `develop` como destino.
- Uma pessoa independente da autoria aprova a alteração.
- As evidências ligam a implementação aos requisitos aplicáveis de funcionalidade (RF), aceite (AC), validação (VAL) e operação (OP).
- A entrega está livre de código temporário, segredos, dados pessoais reais e regras institucionais inventadas.

## 8. Riscos e respostas

| Risco | Resposta prevista |
| --- | --- |
| Trabalho acima da capacidade | Conferir horas por pessoa em 08/01. Redistribuir tarefas e registrar critérios em risco sem deslocar marcos nem consumir a estabilização. |
| Sobrecarga dos líderes com revisão e implementação | Reservar horários de revisão e repassar atividades não críticas a outros desenvolvedores. |
| Política de aptidão ainda indefinida | Manter o motor parametrizável, identificar as políticas sintéticas nos testes e devolver **Pendente** se faltar política ou evidência suficiente. |
| Fonte do Bússola indisponível | Registrar os bloqueios de C-07 e C-08. Manter a migração pendente mesmo após ensaio sintético. |
| Integração deixada para a última semana | Exigir uma versão candidata e um ensaio de ponta a ponta em 22/01. |
| Formação dos novos integrantes interfere no caminho crítico | Manter as atividades supervisionadas, fora das dependências críticas e baseadas em cenários sintéticos. |
| Expansão para CRM, comércio do Bazar, escola ou prontuários | Tratar a proposta como solicitação de mudança fora do compromisso de janeiro. |

## 9. Acompanhamento e controle de mudanças

- Realizar verificações semanais em **08/01, 15/01 e 22/01**.
- Congelar o escopo no ensaio de 22/01. Reservar 25 a 29/01 para estabilização, documentação, ensaio e demonstração. Somente de 25 a 27/01 os dois líderes podem aprovar juntos uma funcionalidade excepcional. Registrar impacto e testes. A PR continua exigindo revisão independente.
- Manter todas as datas fixas. Se algum critério obrigatório falhar, registrar a demonstração de 29/01 como parcial.
- Registrar o responsável e o impacto de cada impedimento. Manter a situação real visível até sua resolução.
- Usar o [cronograma de desenvolvimento](./cronograma-desenvolvimento.md) para consultar os períodos de execução e os critérios de cada marco.

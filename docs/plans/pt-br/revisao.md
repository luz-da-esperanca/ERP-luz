# Revisão do planejamento de janeiro de 2027

**ERP Social Luz da Esperança** · 31/12/2026 · Versão 2.1 · [Plano](./plano-desenvolvimento.md) · [Cronograma](./cronograma-desenvolvimento.md)

**Demonstração em 29/01, com seis desenvolvedores.** Na frente de Fabrício trabalham ele e Gabriel (dev). Na de Gabriel (Biel) trabalham ele, Erick, Felipe e Paulo. Fabrício e Biel desenvolvem, revisam e coordenam. Cada pessoa entra uma única vez no cálculo de horas.

## 1. Distribuição do trabalho e correções

| Frente | Execução | Revisão e conferência |
| --- | --- | --- |
| Chamada | Fabrício implementa PB-15 no celular. Biel implementa PB-16 para presença fora da lista. | Biel revisa PB-15 e Fabrício revisa PB-16. Abrir PRs separadas. Se ambos contribuírem, outro desenvolvedor independente revisa. |
| Cadastro e ficha | Felipe cuida das numerações (PB-07). Erick integra dados domiciliares e econômicos (PB-08) após PB-06. Gabriel (dev) assume PB-09 a PB-11 e a listagem PB-21. | Gabriel (dev) revisa PB-07, Felipe revisa PB-08, Paulo revisa PB-09 a PB-11 e Erick revisa PB-21. |
| Estoque | Paulo persiste a entrada G-06 antes da consulta de lotes em G-07, de Erick. | Felipe revisa os dois itens. Conferir origem, quantidade e saldo disponível. |
| Histórico e alcance | Gabriel (dev) prepara PB-23 na semana 2 e integra na semana 3. Paulo fornece G-15. Biel consolida C-05 e Felipe entrega C-06. | Felipe revisa PB-23, Gabriel (dev) revisa G-15, Fabrício revisa C-05 e Paulo revisa C-06. |
| Aptidão e entregas | Biel coordena C-04. Fabrício e Erick registram o acordo entre PB-20 e G-10/G-11 até 08/01 ou apontam o bloqueio. | Gabriel (dev) revisa o [contrato em proposta](../../contracts/eligibility-and-delivery.md) e a integração. Testar com o serviço real até 22/01. |
| Projetos | PB-12 tem [API](../../../src/modules/activities/http/projects-routes.ts). A [navegação](../../../src/client/navigation/routes.ts) ainda não tem tela de gestão de projetos. | Em PB-13, Biel demonstra como selecionar um projeto existente. Fabrício revisa. |
| Estabilização | Congelar o escopo em 22/01. De 25 a 27/01, qualquer funcionalidade excepcional exige aprovação conjunta dos líderes, impacto e testes registrados. | A revisão da PR continua independente. Em 28 e 29/01 não entram novas funcionalidades. |

**Primeira ação de Fabrício.** Revisar a [PR #28](https://github.com/luz-da-esperanca/ERP-luz/pull/28) e registrar na [issue #11](https://github.com/luz-da-esperanca/ERP-luz/issues/11) a decisão sobre o glossário e as ADRs. O [parecer de Biel](https://github.com/luz-da-esperanca/ERP-luz/issues/11#issuecomment-8243854995) já está publicado. Ao tratar o ambiente inicial e a ADR-0006, citar a revisão independente por causa da participação de Fabrício na implementação. A [#6](https://github.com/luz-da-esperanca/ERP-luz/issues/6) foi encerrada. A ratificação completa de C-01 segue em aberto.

## 2. Capacidade até a versão candidata

O cálculo considera de 6 a 8 horas semanais por pessoa. O time confirma a disponibilidade em 08/01. Os cinco integrantes em formação e o fim de semana de contingência ficam fora da conta.

| Janela | Por desenvolvedor | Seis desenvolvedores |
| --- | ---: | ---: |
| 04 a 22/01 · três semanas até a candidata | 18 a 24 h | **108 a 144 h brutas** |
| 25 a 29/01 · estabilização | 6 a 8 h | **36 a 48 h brutas** |
| Total das quatro semanas | 24 a 32 h | **144 a 192 h brutas** |

O [escopo](./plano-desenvolvimento.md) mantém **37 itens** — 17 PB, 13 G e 7 C. Inclui a preparação de C-10 e a importação C-08 condicionada à fonte. A viabilidade depende das estimativas de trabalho restante por pessoa.

**Como decidir em 08/01.** Descontar revisão, coordenação, mentoria, reuniões, integração e correções. Se faltar capacidade, redistribuir tarefas e registrar o impacto nos critérios de aceite. Preservar as datas e as horas de estabilização. O maior risco continua sendo a sequência de entregas entre 18 e 22/01.

## 3. Ordem de integração

Os documentos de janeiro atualizam a equipe e os prazos do [planejamento anterior](../../team-docs/Sprint-Planning-ERP-Geral.md#L1-L15). O backlog orienta dependências e critérios de aceite.

| Frente | Ordem de integração a verificar |
| --- | --- |
| [Ficha e cadastro](../../team-docs/Product-Backlog-ERP-Geral.md#L126-L188) | PB-06 → PB-08 → PB-09. PB-10 depende de PB-08 e PB-09. PB-11 depende de PB-08. Proteger os dados desde a primeira gravação. PB-07 é o cadastro de numerações da pessoa. |
| [Chamada e aptidão](../../team-docs/Product-Backlog-ERP-Geral.md#L202-L307) | PB-06 e PB-13 alimentam PB-14, que libera PB-15. PB-16 e PB-17 podem avançar em paralelo após PB-15. PB-19 depende de PB-13. PB-20 requer PB-06, PB-17 e PB-19. PB-21 vem depois de PB-20. PB-18 depende de PB-17. |
| [Atendimento e estoque](../../team-docs/Product-Backlog-ERP-Geral.md#L330-L410) | PB-13 → G-03 → G-04/G-05. G-06 → G-07 → G-08/G-09. G-09 requer também G-06. |
| [Entrega e estorno](../../team-docs/Product-Backlog-ERP-Geral.md#L414-L453) | PB-09, PB-20 e G-07 liberam G-10 com o cadastro existente. G-10 e G-03 liberam G-11 com C-03. G-10 e PB-20 liberam G-12. G-11 → G-13. O teste real de [C-04](../../team-docs/Product-Backlog-ERP-Geral.md#L517-L525) exige PB-20, G-11 e G-12. |
| [Histórico e alcance](../../team-docs/Product-Backlog-ERP-Geral.md#L527-L551) | PB-06 + PB-10 + PB-18 → PB-23. G-05 + G-11 + G-13 → G-15. PB-23 + G-15 → C-05. [G-14](../../team-docs/Product-Backlog-ERP-Geral.md#L458-L473) depende de G-08, G-09, G-11 e G-13. C-06 exige C-05, PB-18, PB-21 e G-14. |
| [Migração e homologação](../../team-docs/Product-Backlog-ERP-Geral.md#L557-L603) | C-07 pode registrar o bloqueio e levantar requisitos desde a primeira semana. C-08 requer C-07, PB-06, PB-10, PB-17, G-05, G-11 e G-08, além de fonte autorizada e conciliação. Para C-10 completo, preservar as dependências de C-04, C-05, C-06, C-08, C-09 e G-13. |

**Consequência para 22/01.** G-13 alimenta G-14 e G-15. G-15 alimenta C-05, e C-05 e G-14 alimentam C-06. Se o estorno só ficar pronto no fim de 22/01, a equipe perde a janela para testar o resultado consolidado. Preparar os contratos na semana 2 e ensaiar uma entrega e seu estorno no início da semana 3. Registrar imediatamente qualquer dependência que inviabilize o ensaio completo.

## 4. Condições para demonstrar com segurança

- **Aptidão e exceções.** Uma pessoa da família com evidência suficiente pode torná-la Apta. Sem política ou evidência conclusiva, a situação é Pendente. Falha técnica é indisponibilidade. Para Não apta ou Pendente, uma justificativa sozinha não autoriza a exceção. Encaminhar ao responsável conforme LAC-03, sem concessão nem negativa automática. Consultar a [ERS, RF-APT](../../ERS%20%E2%80%94%20ERP%20Social%20Luz%20da%20Esperan%C3%A7a.md#L327-L339), [RF-ENT-06](../../ERS%20%E2%80%94%20ERP%20Social%20Luz%20da%20Esperan%C3%A7a.md#L386) e o [contrato de integração](../../ERS%20%E2%80%94%20ERP%20Social%20Luz%20da%20Esperan%C3%A7a.md#L816-L826).
- **Dados e regras.** Usar dados sintéticos em janeiro. Manter desabilitados os campos sensíveis sob LAC-05 e LAC-08. Identificar políticas fictícias nos testes. Distinguir as regras provisórias de visita domiciliar (LAC-13) e transferência do Bazar (LAC-07) das decisões aprovadas. Ver [registro institucional](../../contracts/pending-institutional-decisions.md) e [PRD, RN-13](../../PRD-ERP-Luz-da-Esperanca-v1.1.md#L250).
- **Bússola.** O [bloqueio da amostra](../../team-docs/gabriel/c-07-bussola-export-mapping.md#L1-L36) está registrado. Uma eventual amostra autorizada exige tratamento separado do ambiente sintético. Declarar explicitamente a migração pendente se faltar fonte, autorização ou conciliação. A demonstração não encerra o Bússola.
- **Decisões fora da entrega.** [F-R01](../../team-docs/Product-Backlog-ERP-Geral.md#L605-L614) exige conciliação. A [ERS, RF-CAD-07](../../ERS%20%E2%80%94%20ERP%20Social%20Luz%20da%20Esperan%C3%A7a.md#L273) veda deduzir dessa referência uma central de duplicidades ou fusão automática. Registrar a decisão de escopo separadamente. O [C-09 completo](../../team-docs/Product-Backlog-ERP-Geral.md#L585-L593) inclui HTTPS, backup protegido, restauração, contingência em papel e manual. O ensaio de janeiro cobre apenas parte desse aceite.

## 5. Evidências mínimas para cada marco

| Data | O que demonstrar ou registrar |
| --- | --- |
| **08/01** | Responsáveis e revisores de PB-15 e PB-23, disponibilidade por pessoa, situação de C-01, acordo de C-04, evidências de PB-07, PB-08 e G-06. Conferir que o fluxo de atividades consegue usar um projeto. |
| **15/01** | Chamada em celular, correção com motivo, cancelamento com histórico, consulta de vínculos por data, política versionada e entrada com saldo consultável. Identificar o que ainda depende de integração. |
| **22/01** | Executar os três estados de aptidão e uma indisponibilidade técnica. Revalidar uma avaliação alterada. Disputar cinco unidades com dois pedidos de quatro. Repetir a confirmação após perda de resposta, simular falha intermediária, estornar duas vezes e conferir saldo, auditoria e totais. Ver [AC-42 a AC-47](../../ERS%20%E2%80%94%20ERP%20Social%20Luz%20da%20Esperan%C3%A7a.md#L742-L747). |
| **29/01** | Apresentar a versão identificada, CI, PRs, revisões independentes, negação de acesso, totais sem dupla contagem, ensaio de restauração e lista de impedimentos com responsável e impacto. Se algum critério obrigatório falhar, registrar a demonstração como parcial. |

**Base anterior à revisão.** [PR #31](https://github.com/luz-da-esperanca/ERP-luz/pull/31), [plano original](https://github.com/luz-da-esperanca/ERP-luz/blob/aa885ca002857bf0dc2b141ac671aeb7dc5cf2c3/docs/plans/plano_desenvolvimento.md), [cronograma original](https://github.com/luz-da-esperanca/ERP-luz/blob/aa885ca002857bf0dc2b141ac671aeb7dc5cf2c3/docs/plans/cronograma_desenvolvimento.md) e [`develop` em `aa885ca`](https://github.com/luz-da-esperanca/ERP-luz/commit/aa885ca002857bf0dc2b141ac671aeb7dc5cf2c3). A [CI dessa versão](https://github.com/luz-da-esperanca/ERP-luz/actions/runs/52918531142) confirma a base existente. Os cenários de janeiro ainda precisam ser executados.

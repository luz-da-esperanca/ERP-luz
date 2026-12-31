# Cronograma de desenvolvimento de janeiro de 2027

**ERP Social Luz da Esperança** · 31/12/2026 · Versão 2.1 · Execução e revisão em janeiro

> Versão em português do cronograma revisado. Consulte o [plano](./plano-desenvolvimento.md) e o [resumo das correções](./revisao.md).

- **Execução** — 04 a 29/01/2027, com registros de contingência até 31/01.
- **Base técnica** — `develop` no commit [`c9f1a56`](https://github.com/luz-da-esperanca/ERP-luz/commit/c9f1a5679e80a3dff21cf1069717c541412852a7).
- **Situação** — metas para janeiro. A equipe deve confirmar sua disponibilidade na primeira semana de trabalho.

## 1. Período e capacidade prevista

As datas são fixas. A demonstração ocorre na **sexta-feira, 29/01/2027**. O último fim de semana fica fora da capacidade prevista.

- Seis desenvolvedores, incluindo os líderes, com estimativa de 6 a 8 horas semanais por pessoa, somam **108 a 144 horas brutas** até 22/01 e **36 a 48 horas** para estabilização. Total de **144 a 192 horas**.
- Até 08/01, comparar o trabalho restante com as horas por pessoa após revisão, coordenação, mentoria, integração e correções. Redistribuir tarefas quando necessário. Registrar critérios pendentes e impacto em cada marco.
- Os cinco novos integrantes apoiam QA/UI com supervisão, fora dessa estimativa.

## 2. Semana 0 · 1º a 3 de janeiro

| Data | Atividade | Resultado esperado |
| --- | --- | --- |
| 01/01 | Feriado, sem trabalho obrigatório. | Nenhuma entrega prevista. |
| 02 e 03/01 | Leitura opcional do plano e das notas de preparação. | Equipe pronta para começar em 04/01. |

Nenhum marco depende de trabalho nesse período.

## 3. Semana 1 · 4 a 8 de janeiro

| Frente | Responsabilidade principal | Resultado esperado |
| --- | --- | --- |
| Conclusão da revisão de C-01 | Fabrício revisa a [PR #28](https://github.com/luz-da-esperanca/ERP-luz/pull/28) e a [issue #11](https://github.com/luz-da-esperanca/ERP-luz/issues/11). Biel registra o resultado sem presumir aprovação. | C-01 encerrado ou bloqueio remanescente documentado. |
| Busca e vínculos cadastrais | Gabriel (dev) | PB-05 e PB-06 integrados. |
| Numerações e ficha | Felipe (PB-07) e Erick (PB-08) | Verificar numerações por pessoa e integrar dados domiciliares após PB-06. Proteger desde a primeira gravação. |
| Atividades e participação | Biel | Demonstrar seleção de projeto em PB-13 e integrar PB-14 após PB-06. |
| Entrada de estoque | Paulo | Persistir entrada de G-06 com catálogo e origens existentes antes de G-07. |
| Contratos | Fabrício e Biel | Confirmar interfaces de PB-15, histórico e relatórios. |
| [Proposta de C-04](../../contracts/eligibility-and-delivery.md) | Biel coordena Fabrício (PB-20) e Erick (G-10 e G-11) | Registrar as duas decisões sobre entradas, evidências permitidas, versões e falhas. Gabriel (dev) revisa. |
| Integração dos novos participantes | Todos os novos integrantes com os respectivos mentores | Ambiente preparado, apresentação do domínio e primeiros roteiros de QA com dados sintéticos. |

**Marco de 08/01.** Verificar PB-05 a PB-08, PB-13, PB-14 e G-06. Confirmar horas e revisores. Registrar bloqueios de C-01 ou C-04 antes de usar os acordos.

## 4. Semana 2 · 11 a 15 de janeiro

| Frente | Responsabilidade principal | Resultado esperado |
| --- | --- | --- |
| Ficha social | Gabriel (dev) | Integrar PB-09 a PB-11 com campos sensíveis desabilitados. |
| Chamada no celular | Fabrício, com revisão de Biel | Integrar PB-15 antes de PB-16 e PB-17. |
| Presença fora da lista | Biel, com revisão de Fabrício | Integrar PB-16 com cadastro mínimo. |
| Correções e política | Fabrício | Integrar PB-17 e versionar PB-19. Preparar PB-20 para usar PB-06, PB-17 e PB-19. |
| Atendimentos e estoque | Erick (G-03 e G-07), Paulo (G-04 e G-05), Felipe (G-08 e G-09) | Integrar atendimentos e estoque. Verificar unicidade da referência do Bazar. |
| Histórico e relatórios | Gabriel (dev) em PB-21 e PB-23, Biel em C-05, Felipe em G-14 e C-06, Paulo em G-15 e C-09 | Preparar consultas, contratos de dados e ensaio operacional. |
| Formação | Mentores | Executar roteiros sintéticos de cadastro, chamada e estoque. |

**Marco de 15/01.** Demonstrar chamada no celular, correção com motivo, cancelamento com histórico, política versionada, vínculos por data e saldo disponível. Conferir pré-requisitos para integrar entregas.

## 5. Semana 3 · 18 a 22 de janeiro

| Frente | Responsabilidade principal | Resultado esperado |
| --- | --- | --- |
| Frequência e aptidão | Fabrício | Integrar PB-18 e PB-20. |
| Listagens e histórico | Gabriel (dev) | Integrar PB-21 após PB-20 e PB-23 após PB-18. |
| Confirmação e estorno | Erick, com Felipe em G-11 | Ensaiar G-10, G-11 atômico e G-13 no início da semana para alimentar relatórios. |
| Exceções de entrega | Paulo | Validar G-12 conforme LAC-03. Uma justificativa sozinha não autoriza exceção. |
| Aptidão e entregas | Biel com Fabrício, Erick, Felipe e Paulo | Testar C-04 com serviço real, três estados, datas históricas, evidência alterada e indisponibilidade. |
| Histórico e alcance | Paulo (G-15), Biel (C-05), Felipe (G-14 e C-06) | Conciliar totais após estorno com dados dos módulos integrados. |
| Bússola | Gabriel (dev) | Mapear exportação e corte em C-07 ou registrar lacunas. Verificar autorização da fonte e horas restantes antes de C-08. Preservar PB-23 e documentar bloqueios. |
| Operação e aceite | Paulo (C-09) e os dois líderes (preparação de C-10) | Ensaiar backup e restauração. Reunir evidências e identificar critérios pendentes. |
| Formação | Mentores | Coletar evidências de cenários sintéticos de ponta a ponta e uso no celular. |

**Marco de 22/01.** Ensaiar a versão candidata de ponta a ponta. Registrar concorrência, repetição, reversão de falhas, estorno, negação de acesso, totais e bloqueios. Congelar o escopo.

## 6. Estabilização · 25 a 29 de janeiro

| Período | Atividade | Resultado esperado |
| --- | --- | --- |
| 25 a 27/01 | Corrigir bloqueios do ensaio. Somente neste período os dois líderes podem aprovar juntos uma funcionalidade excepcional, com impacto e testes registrados. | Revisão independente da PR e testes de regressão aprovados nos fluxos afetados. |
| 28/01 | Revisão final, manual de operação, notas de capacitação e roteiro da demonstração. | Conjunto de evidências pronto. |
| 29/01 | Demonstração técnica e registro da entrega. | Os dois líderes registram versão, verificações e bloqueios. Se faltar algum critério obrigatório, registrar demonstração parcial. |

## 7. Contingência · 30 e 31 de janeiro

Reservar o fim de semana para registros de encerramento ou uma correção inevitável. O planejamento não contabiliza horas de desenvolvimento nessas datas.

- Se uma integração crítica falhar após 29/01, registrar o incidente, o responsável e o impacto, mantendo fiel o relato da entrega.
- Durante a contingência, não ampliar o escopo, declarar a migração concluída ou autorizar a entrada em produção.

## 8. Ritmo de trabalho

- Fazer atualizações diárias breves sobre progresso e bloqueios, presencialmente ou de forma assíncrona.
- Integrar as mudanças ao longo da semana para reduzir o risco de concentrar a integração no último dia.
- Reservar tempo de desenvolvimento e revisão para os dois líderes. Seguir a [escala do plano](./plano-desenvolvimento.md) e substituir o revisor se ele contribuir na PR.
- Direcionar as PRs para `develop`. A integração exige CI aprovada e revisão por alguém que não participou da autoria.
- Seguir a seção 6 durante a estabilização. Após 27/01 não há exceções para novas funcionalidades.

## 9. Pré-requisitos para avançar

| Dependência | Condição para avançar |
| --- | --- |
| PB-06 → PB-08 → PB-09 | Vínculos históricos antes dos dados domiciliares e das necessidades declaradas. |
| PB-08 + PB-09 → PB-10 | PB-11 pode avançar após PB-08. Proteger a primeira gravação. |
| PB-06 + PB-13 → PB-14 | Usar PB-04 e a API de projetos de PB-12 para atividades. |
| PB-14 → PB-15 | PB-16 e PB-17 podem avançar em paralelo após PB-15. |
| PB-06 + PB-17 + PB-19 → PB-20 | PB-13 libera PB-19, PB-17 libera PB-18 e PB-20 libera PB-21. |
| PB-13 → G-03 | G-04 e G-05 dependem de G-03. |
| G-06 → G-07 | G-08 exige G-07. G-09 exige G-06 e G-07. |
| PB-09 + PB-20 + G-07 → G-10 | Usar PB-04, necessidades, aptidão oficial e saldo disponível. |
| G-10 + G-03 → G-11 | Confirmar com C-03 antes de estornar em G-13. |
| PB-20 + G-11 + G-12 → C-04 | G-12 exige G-10 e PB-20. Usar o serviço real. |
| PB-23 + G-15 → C-05 | PB-23 exige PB-06, PB-10 e PB-18. G-15 exige G-05, G-11 e G-13. |
| C-05 + PB-18 + PB-21 + G-14 → C-06 | G-14 exige G-08, G-09, G-11 e G-13. |
| C-07 → C-08 | Exigir PB-06, PB-10, PB-17, G-05, G-11, G-08, fonte autorizada, IDs estáveis e regras de corte. Conciliar antes do aceite. |
| C-10 | Aceite completo exige C-04, C-05, C-06, C-08, C-09 e G-13. |

## 10. Trilha dos novos integrantes

| Período | Atividade |
| --- | --- |
| Semana 1 | Integração à equipe, acesso ao ambiente com dados sintéticos, glossário e primeiros roteiros de QA do cadastro. |
| Semana 2 | Roteiros de chamada e estoque, observações de usabilidade dos formulários e registro de problemas. |
| Semana 3 | Cenários sintéticos de ponta a ponta, verificações em celular e coleta de evidências. |
| Estabilização | Apoio à regressão, às notas de treinamento e à demonstração. |

A equipe supervisiona todas essas atividades e nenhuma delas bloqueia o desenvolvimento. Os desenvolvedores continuam responsáveis pelos testes e pela revisão formal.

## 11. Critérios de aceite técnico em 29/01

A entrega de janeiro exige o cumprimento das oito condições abaixo.

1. O fluxo integrado funciona em ambiente navegável com dados sintéticos.
2. Os testes unitários e de integração pertinentes, a checagem de tipos, o lint e o build foram executados e aprovados.
3. As operações protegidas exigem autorização no servidor, auditoria e confirmação de operação.
4. A entrega atômica, a repetição da confirmação, a concorrência pelo saldo e o estorno funcionam conforme os requisitos.
5. A aptidão preserva evidências e retorna **Pendente** se faltar política ou evidência suficiente. Uma falha técnica informa indisponibilidade sem alterar estoque.
6. Os relatórios explicam os totais, evitam dupla contagem e respeitam os perfis de acesso.
7. Documentar o ensaio de backup e restauração. Conferir também HTTPS, proteção das cópias, contingência em papel e manual para concluir C-09.
8. Todo bloqueio em aberto tem responsável e impacto explícitos.

A demonstração sintética não conclui C-08 nem o aceite institucional de C-10. A entrada em produção e a desativação do Bússola exigem autorizações próprias.

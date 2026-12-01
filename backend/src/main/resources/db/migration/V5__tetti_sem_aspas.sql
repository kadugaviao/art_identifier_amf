-- Sem aspas na fala do Meneghetti: no painel a aspa de abertura fica lá em cima e a de fechamento,
-- sozinha no fim do texto, parecia sobrar. O "contou:" já mostra que é a fala dele.
UPDATE artwork SET story = replace(replace(story, '“', ''), '”', '') WHERE slug = 'tetti-di-gubbio';

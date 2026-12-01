-- Técnica da obra, mostrada no painel da história abaixo do artista (não é narrada). Opcional.
ALTER TABLE artwork ADD COLUMN technique VARCHAR(200);

UPDATE artwork SET technique = 'Acrílica e esmalte sobre tela' WHERE slug = 'fiori';
UPDATE artwork SET technique = 'Óleo sobre tela' WHERE slug = 'tetti-di-gubbio';

-- Immagini principali del sito (hero della homepage e pagina Chi siamo), caricate dal pannello.
alter table restaurant add column if not exists hero_image_url text;
alter table restaurant add column if not exists about_image_url text;

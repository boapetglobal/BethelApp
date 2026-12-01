insert into public.sermon_categories (slug, name, sort_order) values ('sunday_school', 'Sunday school', 35) on conflict (slug) do nothing;

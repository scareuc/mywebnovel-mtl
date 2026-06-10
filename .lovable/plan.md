## Hide translator-facing UI from public pages

### Goal
Readers should not see any indication that the platform recruits or hosts multiple translators. Everything backend stays intact.

### Changes

1. **Home page**
   - Remove the "Apply as a translator" CTA button.
   - Reword hero description: replace "approved translators" with neutral copy about curated translations.
   - Replace the "Curated translators" feature card with a "Curated translations" card and neutral body copy.
   - Reword the empty-state message ("No novels published yet…") to remove the translator call-to-action.

2. **Novel detail page**
   - Remove the "Translated by {owner.display_name}" line so individual translator names are not shown publicly.

3. **Routes untouched**
   - All backend tables, server functions, `/translator/*` routes, and admin dashboards remain exactly as-is. The `/translator/apply` page simply becomes unlinked from public navigation.

### Why this is enough
- The only public places where translators are mentioned are the home hero/features and the novel-byline. Removing/hiding those eliminates the impression of a multi-translator platform without touching any data or APIs.
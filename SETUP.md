# How to edit your website

All the content is in the **`_data`** folder. You never need to touch the HTML.

To edit anything: open the file on github.com, click the ✏️ pencil, change the text, then click **Commit changes**. The site updates in about 1 minute.

| To change...                                        | Edit this file            |
|-----------------------------------------------------|---------------------------|
| Name, headline, bio, photo, CV, stats, contact links | `_data/profile.yml`       |
| News ticker                                         | `_data/news.yml`          |
| Research cards                                      | `_data/research.yml`      |
| Publications (add new papers at the top)            | `_data/publications.yml`  |
| Journal tiles / cover images                        | `_data/journals.yml` + `images/covers/` |
| Experience & education                              | `_data/experience.yml`    |
| Editorial, awards, mentoring, talks                 | `_data/service.yml`       |
| Top menu                                            | `_data/navigation.yml`    |
| Page titles / intro text under the title            | the top lines of `research.html`, `publications.html`, etc. |
| Colours                                             | top of `assets/site.css`  |
| Animation speed                                     | `CYCLE` in `assets/site.js` |

## Adding your photo
1. Open the `images` folder → **Add file → Upload files** → upload e.g. `profile.jpg` (square, at least 400×400).
2. In `_data/profile.yml` set `photo: "profile.jpg"`.

## Adding a CV download button
1. Upload a **public** CV (no date of birth, home address or phone) to the `files` folder.
2. In `_data/profile.yml` set `cv_pdf: "your-file-name.pdf"`.

## Adding a figure to a research card
Upload the image to `images/`, then in `_data/research.yml` set `image: "your-image.png"` for that card.

## Rules for the .yml files
- Keep the indentation (spaces) exactly as it is. Never use tabs.
- Text containing a colon (:) must be inside "quotes".
- If the site stops updating, open the **Actions** tab: a red ❌ means a typo in the file you last edited.

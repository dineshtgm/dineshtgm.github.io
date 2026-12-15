# Putting this site online (about 20 minutes)

This folder is a complete website. Every file is already filled in with your content.

## 1. Create the repository
1. Sign in to github.com with the account you'll keep long term. It should use your personal email.
2. Click **+ → New repository**.
3. Name it exactly `USERNAME.github.io`, replacing USERNAME with your GitHub username. Set it to **Public** and don't add a README.

## 2. Upload the files
GitHub's web uploader takes only 100 files at a time, and this site has about 310, so use **GitHub Desktop** (free, Windows/Mac):
1. Install GitHub Desktop and sign in.
2. **File → Clone repository** and pick `USERNAME.github.io`.
3. Copy everything from this folder into the cloned folder, including the hidden `.github` folder.
4. Type a summary such as "First version", click **Commit to main**, then **Push origin**.

## 3. Turn on the website
1. In the repository on github.com, go to **Settings → Pages**.
2. Under **Source**, choose **GitHub Actions**.
3. Open the **Actions** tab and wait for the green tick (2–4 minutes).
4. Your site is live at `https://USERNAME.github.io`.

## 4. If you rename your GitHub account
Open `_config.yml` and change these two lines:
- `url : https://dineshtgm.github.io`
- `repository : "dineshtgm/dineshtgm.github.io"`

## 5. Before you share the link
- [ ] Replace `images/profile.png` with your photo, keeping the same file name (a square photo works best).
- [ ] Add 1 figure per research theme (instructions at the top of `_pages/research.md`).
- [ ] Add DOI links to your publications: in each file in `_publications/`, uncomment the `paperurl:` line.
- [ ] Optionally upload a PUBLIC CV (no date of birth, address or phone) as `files/cv.pdf`.

## Everyday editing (no software needed)
Open any file on github.com, click the pencil icon, edit, then click **Commit changes**. The site updates in about 2 minutes.

| To change...                 | Edit this file                  |
|------------------------------|---------------------------------|
| Home page text               | `_pages/about.md`               |
| Research themes              | `_pages/research.md`            |
| CV page                      | `_pages/cv.md`                  |
| Sidebar (name, links, email) | `_config.yml`                   |
| Top menu                     | `_data/navigation.yml`          |
| Add a paper                  | copy any file in `_publications/` and edit it |
| Add a talk                   | copy any file in `_talks/` and edit it        |
| Colours                      | `site_theme:` in `_config.yml` (default, air, sunrise, mint, dirt, contrast) |

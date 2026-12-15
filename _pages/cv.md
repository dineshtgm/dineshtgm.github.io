---
layout: archive
title: "CV"
permalink: /cv/
author_profile: true
redirect_from:
  - /resume
---

{% include base_path %}

<!-- To offer a PDF download: upload a PUBLIC version of your CV (no date of birth, home address
     or phone number) to the files/ folder as cv.pdf, then remove the <!- - and - -> around the next line. -->
<!-- [Download CV (PDF)](/files/cv.pdf) -->

Experience
======
* **Postdoctoral Researcher**, 2025 – present
  * Advanced Electronics and Sensors Lab, Dept. of Materials Science and Chemical Engineering, Hanyang University ERICA, Korea

* **Graduate Researcher and Teaching Fellow**, 2019 – 2025
  * Polymer Materials Lab, Korea National University of Transportation, Korea

Education
======
* **Ph.D., Polymer Science and Engineering**, Korea National University of Transportation, 2025
  * Thesis: Polyurethane composite films for high thermal conductivity and electromagnetic interference shielding effectiveness
  * Academic Excellence Award (2025)
* **M.Tech., Nanotechnology**, SASTRA Deemed to be University, India, 2019
* **B.Tech., Chemical Engineering**, Kongu Engineering College, India, 2016

Skills
======
* **Fabrication:** 3D freeze casting (random and vertical alignment), stretching-induced alignment, electrospinning, doctor-blade casting, vacuum filtration, sugar/salt templating, 3D printing
* **Characterization:** thermal diffusivity analysis (laser flash), vector network analysis for EMI shielding, FE-SEM, XRD, FTIR, TGA, DSC, zeta potential and particle size, tensile testing, IR thermography, contact angle
* **Software:** OriginPro, Autodesk Fusion 360, ChemDraw, Adobe Photoshop and Lightroom

Service
======
* Editor, *Discover Composites* (Springer Nature)
* Guest Editor, special issue on advanced polymer composites for EMI shielding, *Polymers* (MDPI)
* Reviewer: 60+ verified reviews for 14 journals, including *Small*, *Chemical Engineering Journal*, *ACS Applied Materials & Interfaces*, *J. Mater. Sci. Technol.* and *Ceramics International*

Publications
======
  <ul>{% for post in site.publications reversed %}
    {% include archive-single-cv.html %}
  {% endfor %}</ul>

Talks and Presentations
======
  <ul>{% for post in site.talks reversed %}
    {% include archive-single-talk-cv.html  %}
  {% endfor %}</ul>

Teaching and Mentoring
======
  <ul>{% for post in site.teaching reversed %}
    {% include archive-single-cv.html %}
  {% endfor %}</ul>

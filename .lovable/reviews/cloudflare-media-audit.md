# Cloudflare media link audit

Checked on 20 December 2026 using public HTTP HEAD requests. Movies excluded.

## Confirmed copies

- 539 of 622 unique Assets/local-media URLs answered HTTP 200 at their matching images-bucket keys.
- Updated direct media references, legacy pages, document badges, imported graphics, loader images and install icons to confirmed R2 copies.
- Existing document, PDF-cover, lesson thumbnail and Howwe/DJ Erycom audio consumers already prefer their R2 copies; original catalog addresses are retained as stable hashing identifiers and quiet fallback sources.
- Music artwork: 50 correctly named SHA-256 baked images checked, 50 HTTP 200. Shared artwork resolver now prefers music/artwork/{24-character-hash}.webp in the images bucket. This sample does not confirm every artwork upload.
- Ugandan radio logos: 9 station rows (7 unique logo URLs) with verified copies now prefer R2; 59 checked keys returned 404 and one check failed. Ugandan TV: all 16 checked keys returned 404. International logos retain existing Cloudflare-first behavior.

## Verification

- 99 focused checks passed, 3 pre-existing checks skipped. Desktop and phone browser checks confirmed the door and all 17 class covers load from R2.
- Application compilation passed after the final source changes.
- The earlier full suite had four failures: three old source-URL expectations were updated and now pass; one independent GitHub Pages education export expectation remains outside this media-only change.

## Not found at migration keys

83 original Assets/local-media keys returned 404. Two graphics were subsequently confirmed under alternate keys: media/tertiary-cover.jpg and media/google-drive.webp, both HTTP 200; both now resolve to those R2 links. The remaining 81 missing keys are 79 font files, door audio and page-turn audio, left at their existing addresses rather than redirected to broken R2 links. The audit does not list private buckets or prove files are absent under unrelated keys.

- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/800cf087-b092-43de-a94e-f7e10548a715/caveat-bold.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/770c0880-a7b1-4486-83f3-e7f6e0149a6b/caveat-semibold.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/51e37768-6508-42bd-83a7-40a29d3bfa7e/google-drive.webp → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/79d2032b-1bc2-4c6e-94c1-3d4919879d0a/tertiary-cover.jpg → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/a524e0e9-dce3-42d5-87c3-a20fe9068063/3724c8a8-fa-brands-400.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/2cb2b254-5980-47e7-bf63-5b4549aaa37e/37fbf11c-turnpage.mp3 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/13ef44e3-64b4-4295-aeac-b93c9a52de82/168e2956-fa-solid-900.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/e342e71b-d346-48e4-a962-6e078874cb20/34bc2c11-fa-regular-400.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/e1d1cbfa-6e74-41bd-ae2a-a1dfcccd56f8/door.mp3 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/ff9965ba-b973-48d3-a096-26ba0aedd25b/0c46fc34202128a8.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/95a564b0-c73b-4753-ad74-698b03494330/b9e4be5c518ef61f.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/e66f155e-944b-47a1-93ea-437213f6433e/a71bd6288d91fefa.eot → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/358d3db6-dab6-474c-973e-12cb3e221f9a/04b5819e5fda6038.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/425cd9c0-cb94-4262-ad80-8b1b4d056d26/07f43cc74eb81684.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/35f9a0fb-5704-40d0-9476-34ed8707fab2/b36dae3659e14fe5.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/4360dbc5-ed15-45f4-9806-5e7415b74721/c062627ec16ce1b4.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/31107a0d-c212-469a-9054-6c4eb628e824/92c68237a8678d36.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/f7f7639e-8b24-4604-933c-dcb96e375946/23f931dc9e4c044c.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/aa26a53a-b4ad-44d0-9f57-678b92ff503b/90a469f8becd8517.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/bdb584e1-2fef-4ed1-b4a3-c144e217b761/c2e373005a07b23e.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/d1a0794b-efa1-422c-a750-f8ac00e8bc09/b4e271ef696a6d64.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/ffe16747-565c-4235-99c0-f239ae0724bd/aff6d74f6143fbad.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/1632033c-8ac1-40ca-b31e-d14d491691bf/d6d0b25ab09abe35.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/5eaecb5c-85e4-4123-9be9-05ddaf4e7897/a26bf6c4066ae7ec.woff → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/df27b126-342f-4b8b-bc5b-d6a485284f55/36e1b5c38e6966c0.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/35fee46d-a2a2-4830-aada-908a423bd533/dfbe6fa02edaf21e.woff → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/490f4efa-3cc3-40f2-8b96-823c6691a2e5/28fd945975a0f333.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/efd48850-463d-499f-9cbc-d15a7e0473c7/547062430ce141b8.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/ce7b40ab-f854-468e-a203-c74c132e08cc/bafd4efc-ijwhbxyifdniv7fqj2md8wu.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/615ba6b5-4b88-4081-84dd-cd673d2c0cfa/94558f07-ijwhbxyifdniv7eyjmmd8wu.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/2cbc2303-a90f-4ff8-a57f-facc5ec10d05/09e89ed8-ijwhbxyifdniv7fcimmd8wu.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/0a1f671b-a46a-4f5c-9956-d46047ce026a/63571405-ijwkbxyifdniv7nbrxk.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/5088f44e-0409-4227-ba01-41e8e5343cd5/6981bb38-ijwhbxyifdniv7f6igmd8wu.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/0f21260f-2935-4750-b249-f0eb1fb824b6/598970410a88ee2c.eot → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/d32bf383-112c-40f7-aaee-0b30b85d0c8d/267ca250e9e68bfe.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/b31b05bc-60ca-4c4a-a8c5-9c5bfef948ff/ce20d424f4b55c2a.woff → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/e92dbbc2-6c4c-4956-9e9e-885eb94d21d2/ea4d092734404745.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/f1722575-6201-41e3-875e-603385f62af5/bac257ab594f4c77.woff → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/decb62fe-2684-476e-8f4b-41a26ba03d59/8e804f46c1570658.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/28f4b9d2-7200-471a-ab00-96fa4799fc53/323b32af311ce277.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/c9a8f43a-d2d1-41b3-af96-e306b3d4e234/6384d8cbfc9f23bf.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/a46e46d9-97d3-4462-8802-22772fb22efc/90239d4a998296bb.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/3814b783-1622-42c8-a24d-ae635fa83c81/e3ffc8818f7ae05a.woff → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/2f84c794-9703-4f04-bf1b-7d52660f77eb/a6500f279f8443ee.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/3db26ad5-ac09-49b7-b427-86c06b6eedf2/187393a974ed6595.woff → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/308095a5-b22e-45be-913a-6c0a4659e2d5/b5e96f725c280b08.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/86f91ced-3772-4765-80ef-e0431267e594/65fcd93e-fontawesome-webfont.woff → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/0aad8667-f93a-4c4f-957c-568983cd7c5d/6dea3355-themify.woff → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/c35adb12-6307-4a8d-8685-87234fd01e2f/ce752a45-fontawesome-webfont.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/7387be01-826d-4e9c-8de8-5f11d1bc3cec/d5b1e266-fluhrq6tzzclqej-vdg-iuiadsncihq8tq.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/8c84ff82-7629-4915-acf1-2eafb2a58dec/5064df55-materialdesignicons-webfont.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/92ac6182-1910-436a-93f1-b0a4c286233e/443eb8d5-fontawesome-webfont.eot → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/f056b7d9-19b9-489b-9de7-a05170bc3bf8/72db0bf1-fontawesome-webfont.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/4019731b-17b4-467d-8901-c06fa53dcf9a/24cc0bc0-fontawesome-webfont.eot → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/e4d74fc7-a95c-433d-9421-3e6ecadc59e9/fa3e9aee-weathericons-regular-webfont.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/3ae90951-c1e9-495a-b567-98434e019094/5915e302-simple-line-icons.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/bf9cfb54-b4a1-4c8b-8769-07af036194c1/097d6b870874fe77.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/b4fc6b37-f86c-47d9-bd80-f84f88551bf1/383afced6e6fbfdb.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/9a313fa0-46a9-449f-aeee-4f8c4beff132/5147bebad6726895.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/539b4c93-6440-4acb-a31f-5997ecc7c28e/5cdc4d2775946a5d.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/e92916b6-9319-4031-ac34-f2ea07c6fa81/5f05dcb799862062.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/42065946-8dad-40ed-a75f-983299e1c88f/6f15a69a8d249cd2.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/a4c6dfe6-8087-41e8-96c1-1d84441e84f5/712dc92eedf3e211.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/bad7d598-4b8a-4035-96d4-cfb94aa74326/84d68200b8ae116f.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/4614caf2-1267-4108-8414-cd899b4cdc66/87f1e2782b8fbcdf.woff → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/fec76d82-3e53-41de-be75-3cfe6ed96bf0/97571677a19b1dd7.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/4b66204b-ce4b-4415-a168-55e4d8f5eb8f/9f101038fec9a947.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/6d599e0d-95de-4cb3-a242-8a37077e9734/c5c3b735241bea0b.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/e6536c6e-90de-43eb-8fe2-a222a6adc27d/cc4b070cdb765a4f.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/61b49b57-eb1a-4a27-9891-c0fa39d199b4/cf171aa4cb4c43bb.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/b89affbf-3627-4ffe-8b60-0c4acc577c3e/d04c3d19b0f7cc45.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/a0c7fb5f-8cee-4401-9387-fc662e8d9157/d2b99d67b92bfa00.woff → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/1f960919-c685-4bcb-8a24-7dcc814c1d05/dcc972d81df7528a.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/2b811376-f680-4d2e-80a0-434804af46ba/fb612611169d2b87.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/56f0b34e-67e2-4bc8-a069-39885023d646/fa-brands-400.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/a8cebb6a-01f4-4ad5-a740-c311a99b7463/fa-solid-900.woff → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/4d7c9a6e-9cf4-44bf-8a84-7b6b6c65c613/fa-solid-900.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/2b1b95de-71a0-4533-9d04-4084d7c1e2c5/fa-brands-400.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/3405475a-3e70-4806-80bd-20e0233b827c/fa-regular-400.woff2 → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/71eba843-51e7-4521-9f06-267bd1d764c1/fa-brands-400.woff → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/bb3d89dd-8541-401b-9795-c5ed148486e0/fa-regular-400.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/eb15ea6c-5aa1-4227-84bc-a88ce76c22bb/fa-solid-900.ttf → 404
- https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/a02ab1d4-8432-41d8-ba6d-59e6cebf5ab8/fa-regular-400.woff → 404

# Élan — Coach platform

A lightweight, responsive coach showcase with French (default), English and Arabic. Arabic uses a right-to-left layout. Built with HTML, CSS and native JavaScript modules; no install or build step is needed.

## Local preview

Run `npm start` and open http://127.0.0.1:4178. Run `npm test` for calculator and translation checks. The deployable website is in `dist/`.

## Personalize

- Branding is an illustrative concept called Élan. Replace it with the coach's identity, verified qualifications and actual service information.
- Replace `dist/assets/coaching-session-v2.jpg` with the coach's own authorized photo when available. The current stock photo is illustrative, not the coach's identity.
- Add the real email address and/or international WhatsApp number in `dist/site-config.mjs`. The contact section appears only when a valid destination is configured. No fake booking or message submission is shown.
- Copy lives in `dist/translations.mjs`, with matching keys in French, English and Arabic.

## Calculator behavior

Weight is accepted from 20–400 kg and height from 100–250 cm. The tools are intended for adults aged 20 and over. The calorie calculator accepts integer ages 20–100 and is not intended for pregnancy or breastfeeding.

BMI is weight / height² and is rounded to one decimal before applying adult reference categories. Source: https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html

Daily maintenance calories use the simplified Mifflin–St Jeor resting-energy equation: `10 × kg + 6.25 × cm − 5 × years + 5` (male coefficient) or `−161` (female coefficient), multiplied by an approximate activity factor of 1.2, 1.375, 1.55 or 1.725 and rounded to 10 kcal. Source: https://pubmed.ncbi.nlm.nih.gov/2305711/

No diet deficit, goal weight, body-fat percentage or medical diagnosis is generated. These are estimates with brief explanations and sources in the interface.

French decimal commas, Western decimal points, Arabic-Indic and Persian digits are supported. Measurements stay in page memory and are never sent or saved by the application. Only the selected language is stored in localStorage. Google Fonts is used with system-font fallbacks.

## Image credit

Anna Shvets / Pexels, illustrative training photo: https://www.pexels.com/photo/a-trainer-teaching-a-woman-4587405/

## Hosting

Private Sites project: `appgprj_6b26551140d8819192a83e3f57173287`. Static configuration is tracked in `.openai/hosting.json`.

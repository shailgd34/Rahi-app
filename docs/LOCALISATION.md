# Localisation & Internationalisation

- **Completed Languages:** English (`en`) and Hindi (`hi`) across `src/locales/en/translation.json` and `src/locales/hi/translation.json`, wired via `i18next` and `react-i18next`.
- **Fonts & Scripts:** `Plus Jakarta Sans` for Latin and `Noto Sans Devanagari` for Devanagari (`html[lang="hi"]` swaps primary font family automatically).
- **Future Readiness:** `LANGUAGE_OPTIONS` in `src/locales/i18n.ts` marks planned regional languages (`mr`, `ta`, `te`, `bn`, `kn`, `ur` including `rtl` metadata) as `Planned` without pretending they are translated. `COUNTRY_CODES` in `Input.tsx` and `AppSettings` isolate India (`IN` / `INR`) as the initial demo market while keeping currency, dial codes, and verification rules configurable.

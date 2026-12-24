# Frågorna

Frågor och svar redigeras i kalkylarket **Malmö CityQuiz frågor och svar** i Google Drive:
https://docs.google.com/spreadsheets/d/1x0kTxmcFyTJ8JOa_cXR5CSfN743PDaQC3hG6-QRqzOg/edit

Appen hämtar arket varje gång den startas med internet. Då måste arket vara delat med
"Alla med länken: läsbehörighet".

`fragor.json` är en kopia som följer med i appen och används utan internet.

Kategorierna i appen är fyra: Historia, Arkitektur & konst, Kultur & personer, Mat & kuriosa.

# Byta startbild

Byt filen `src/assets/start.jpg` (1080 x 2337 punkter). Statyn som rör sig ligger i
`src/assets/start_staty.png`. Har den nya bilden ingen staty: sätt `STATY` till `null`
högst upp i `src/screens/HomeScreen.js`.

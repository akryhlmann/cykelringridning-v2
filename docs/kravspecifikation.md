# Kravspecifikation — Cykelringridning (ny platform)

Dec 14, 2026 · @Anders

## Baggrund

Systemet har kørt siden ca. 2010 og trænger til en fuld genopbygning. AngularJS 1.x (frontend) er udgået siden 2021 og modtager ingen sikkerhedsopdateringer; den nuværende datamodel (ét JSON-blob i MySQL) og IT-afhængighed under selve konkurrencedagen skaber unødvendig kompleksitet og driftsrisiko.

Den nye platform skal reducere IT-afhængighed på pladsen, bygges på en vedligeholdelsesvenlig teknologistak og holde sig driftsfri i de 9 måneder om året systemet ikke er i brug.

| Milepæl | Tidspunkt |
| --- | --- |
| Kravspecifikation godkendt | December 2026 |
| Udvikling påbegyndes | Januar 2027 |
| Intern test | Forår 2027 |
| Produktionsbrug | Sommer 2027 |

## Brugere og roller

Fire roller med forskellig adgang; alle tilgår systemet via mobilvenlig browser.

| Rolle | Adgang og ansvar | Typisk antal |
| --- | --- | --- |
| Admin | Fuld adgang: opsætning, korrektioner, resultatoversigt, brugerstyring | 1 |
| Overdommer | Upload skemafotos, godkend point, start kongeridning, ret fejl | 1 |
| Check-in-hjælper | Søg deltager på billetnummer, bekræft check-in, tildel galge og armbånd | 1–3 |
| Offentlig visning | Se live-stilling og endelige resultater — ingen login | Alle |

## Tilmelding

Deltagere tilmelder sig online inden konkurrencedagen. Systemet tildeler automatisk aldersgruppe og genererer et unikt billetnummer.

**Tilmeldingsflow:**

1. Deltager udfylder navn, fødselsdato (bruges til aldersgruppe) og eventuelle kontaktoplysninger
2. Systemet sender bekræftelsesmail med billetnummer
3. Mail indeholder billetnummer øverst (bruges til check-in)

**Admin-funktioner for tilmelding:**

- Overblik over tilmeldte per aldersgruppe
- Mulighed for manuel tilmelding og redigering
- Eksport af deltagerliste
- Lukke/åbne tilmelding

## Event-opsætning

Admin konfigurerer ét event per år inden konkurrencedagen. Alle indstillinger skal kunne ændres frem til konkurrencen starter.

| Indstilling | Beskrivelse |
| --- | --- |
| Fysiske galger | Antal fysiske galger på pladsen (typisk 10) |
| Aldersgrupper | Navn, aldersinterval og armbåndsfarve per gruppe |
| Antal runder | Konfigureres per aldersgruppe |
| Afvikling | Hvilken afvikling hver aldersgruppe kører i (1, 2, …). Aldersgrupper i samme afvikling kører samtidig |
| Galger per aldersgruppe | Antal logiske galger, der tildeles aldersgruppen |
| Galge-kapacitet | Maks. deltagere per galge, konfigureres per aldersgruppe |
| Event-status | Lukket / Tilmelding åben / Check-in / Kørende / Afsluttet |

**Logiske og fysiske galger:** Pladsen har et fast antal fysiske galger, og de genbruges i flere afviklinger. Systemet arbejder med logiske galger, der nummereres fortløbende på tværs af aldersgrupperne. Efter første afvikling omdøbes de fysiske galger til de næste logiske numre. Validering: galgerne i samme afvikling må tilsammen højst fylde antallet af fysiske galger.

**Eksempel (event 2026):**

| Afvikling | Aldersgruppe | Farve | Logiske galger | Deltagere per galge | Pladser |
| --- | --- | --- | --- | --- | --- |
| 1 | 0–6 år | Orange | 1–10 | 10 | 100 |
| 2 | 10–14 år | Grøn | 11–15 | 15 | 75 |
| 2 | 7–9 år | Gul | 16–19 | 15 | 60 |

Den yngste gruppe er den største, men har færre deltagere per galge, og den kører derfor alene på alle fysiske galger i første afvikling.

Deltagere fordeles automatisk på galger ved check-in baseret på aldersgruppe og ledig kapacitet. Admin kan omfordele manuelt.

## Check-in på dagen

Check-in-hjælpere bruger en mobiltelefon eller tablet til at slå deltagere op. Der må ikke kræves login fra deltagernes side.

**Check-in-flow:**

1. Hjælper søger på billetnummer (alternativt navn)
2. Systemet viser deltagerens navn, alder og den foreslåede galge og deltagernummer (næste ledige plads i aldersgruppen)
3. Hjælper bekræfter check-in — deltager markeres som mødt
4. Deltager får det tilsvarende forudtrykte armbånd fra galgens bundt

**Armbånd (forudtrykte):**

- Farve efter aldersgruppe
- Galgenummer (logisk galge) og deltagernummer, gentaget langs hele armbåndet, så det kan læses, uanset hvordan det sidder
- Deltagernummeret er unikt inden for aldersgruppen og fortløbende på tværs af gruppens galger (f.eks. galge 1 = 1–10, galge 2 = 11–20)
- Systemet genererer armbåndsarket til print ud fra event-opsætningen og erstatter det manuelle Google Slides-ark
- Armbånd og pointskemaer genereres fra de samme data, så numrene altid passer sammen

**Admin-funktioner for check-in:**

- Overblik over hvem der er mødt og hvem der mangler
- Manuel tildeling eller omplacering til anden galge
- Annullering af check-in

## Pointtælling

Al pointtælling foregår på papir ved galgerne — ingen tablets eller internet kræves på pladsen. Overdommeren samler skemaerne ind og fotograferer dem til upload.

**Skema (ét per galge):**

- Printet fra systemet før konkurrencen
- Rækker: galgens deltagernumre, forudtrykt (samme numre som galgens armbånd, antal efter aldersgruppens galge-kapacitet)
- Galgenummer, aldersgruppe og farve trykt i hovedet, så skemaet kan identificeres på fotoet
- AI'en skal kun læse point, ikke deltagernumre
- Kolonner: én per runde + totalkolonne
- Stort, tydeligt layout til manuel udfyldelse under pres

**Upload-flow:**

1. Hjælper ved galgen skriver point for hver runde i håndskrift på skemaet
2. Overdommer indsamler alle skemaer efter endte runder
3. Overdommer fotograferer hvert skema med mobiltelefon og uploader til systemet
4. AI-udtræk læser tal fra billedet og foreslår pointregistrering
5. Overdommer gennemgår og godkender (eller retter) før points er officielle
6. Admin kan efterfølgende rette fejl med fuld log

**Krav til AI-udtræk:**

- Genkend håndskrevne enkeltcifre og totaler
- Marker felter med lav sikkerhed tydeligt til manuel kontrol
- Tom celle behandles som 0 point (ikke fejl)
- Resultat vises side om side med det uploadede billede under godkendelse

## Kongeridning

Hvis to eller flere deltagere i samme aldersgruppe ender med samme pointtal efter alle runder, afholdes kongeridning — en omridning der gentages til én deltager har taget flest ringe.

**Flow:**

1. Systemet identificerer automatisk deltagere med pointlighed per aldersgruppe
2. Overdommer starter kongeridning-modul for de berørte deltagere
3. Resultat af hver omridningsrunde registreres (papirskema + foto eller direkte indtastning)
4. Fortsætter til én deltager skiller sig ud
5. Kongevinder registreres og fremgår af den endelige resultatliste

**Krav:**

- Kan have pointlighed i én eller flere aldersgrupper simultant
- Kongeridning-resultater vises adskilt fra de ordinære runder
- Overdommer kan manuelt registrere omridningsresultat uden foto (som fallback)

## Resultater og print

Resultater er offentligt tilgængelige under og efter konkurrencen uden login.

**Live-stilling (under konkurrencen):**

- Vises per aldersgruppe, sorteret efter point
- Opdateres automatisk i realtid når overdommer godkender et skema (WebSocket/SSE)
- Tilgængelig på offentlig URL (kan vises på storskærm)

**Endelig resultatliste (efter afslutning):**

- Komplet placering per aldersgruppe inkl. point per runde
- Kongeridning-vinder fremhævet
- Kan printes direkte fra browseren (printvenligt layout)

**Skema-print (før konkurrencen):**

- Admin printer skemaer direkte fra systemet
- Ét skema per logisk galge med korrekt antal runder og galgens forudtrykte deltagernumre
- Tydelige kolonner: deltagernummer, runde 1 … runde N, total

**Armbånds-print (før konkurrencen):**

- Admin printer armbåndsark direkte fra systemet, grupperet per aldersgruppe og galge
- Printes på standard Tyvek-armbåndsark med 10 armbånd per ark; layoutet skal passe præcist til arket
- Sidste års Google Slides-ark (25 × 19 cm, 10 armbånd per side) bruges som reference for mål og placering

**Omskiltningsoversigt (før og under konkurrencen):**

- Hver logisk galge tildeles en fysisk galge (f.eks. logisk galge 11 = fysisk galge 1); systemet foreslår tildelingen automatisk, admin kan rette
- Printbar oversigt per afvikling: fysisk galge → logisk galgenummer og aldersgruppe/farve
- Printbare galgeskilte med logisk galgenummer og farve, til at sætte op ved hver fysisk galge

## Historik og nøgletal

Deltagerdata slettes efter hvert event, men anonyme nøgletal gemmes år for år, så arrangementer kan sammenlignes over tid.

**Nøgletal per event (gemmes ved afslutning, før deltagerdata slettes):**

- Antal tilmeldte og antal mødte (check-in) — i alt og per aldersgruppe
- Tilmeldingshistorik: antal tilmeldinger per dag fra åbning til lukning
- Udeblivelser (tilmeldt, men ikke mødt)
- Event-opsætning: aldersgrupper, antal runder, galger og kapacitet
- Antal kongeridninger per aldersgruppe
- Pointfordeling per aldersgruppe (gennemsnit, højeste)

**Krav:**

- Nøgletallene må ikke indeholde personoplysninger (navn, fødselsdato, e-mail)
- Admin kan se en oversigt, der sammenligner årene (tabel og grafer)
- Sletning af deltagerdata må først ske, når nøgletallene er gemt

## Tekniske krav

**Platform:**

- Moderne tech-stak (f.eks. Next.js + React) — let at vedligeholde og rekruttere til
- Relationel database med ordentlige tabeller (deltagere, galger, point, events) — ikke én JSON-blob
- AI-billedanalyse til skema-udtræk (f.eks. Claude Vision API)

**Hosting:**

- Skalerer ned til nær nul i de 9 inaktive måneder (lav løbende omkostning)
- Enkel deployment — ingen manuel serveradministration
- Database backup automatiseret

**Netværk og enheder:**

- Mobilvenligt (responsivt) design — alle funktioner brugervenlige på telefon
- Fungerer på mobile 4G/5G-forbindelser — ingen offline-krav, men siden må ikke hænge ved dårlig forbindelse
- Networkuafhængig ved selve galgerne (kun papirskema der)

**Sikkerhed:**

- Admin- og overdommerfunktioner kræver login
- Offentlige sider (resultater, tilmelding) kræver intet login
- Ingen personfølsomme data ud over navn, fødselsdato og e-mail

**Skala:**

- 100–300 deltagere, 10 fysiske galger (ca. 19 logiske fordelt på 2 afviklinger), 3 aldersgrupper
- Maks. ét event aktivt ad gangen

## Åbne spørgsmål

Disse punkter kræver en beslutning inden udvikling påbegyndes.

- [x] **Armbånd-metode:** Forudtrykte armbånd med farve per aldersgruppe, galgenummer og deltagernummer — genereres af systemet (se Check-in)
- [x] **Armbånd-materiale:** Standard Tyvek-armbånd i ark af 10 stk (se Armbånds-print)
- [x] **Fysisk placering:** Ja — logiske galger tildeles fysiske galger, og der printes omskiltningsoversigt og galgeskilte (se Omskiltningsoversigt)
- [x] **Skema-design:** Genereres dynamisk ud fra konfigurationen — kolonner efter aldersgruppens antal runder, rækker efter galgens forudtrykte deltagernumre
- [x] **Kongeridning-foto:** Begge metoder understøttes — foto-upload og direkte manuel indtastning. Overdommer vælger per runde.
- [x] **Offentlig live-stilling:** Realtidsopdatering via WebSocket eller SSE — stillingen opdateres automatisk når overdommer godkender et skema, uden at siden genindlæses.
- [x] **Email-afsender:** Resend (resend.com) — gratis op til 3.000 mails/måned, enkel opsætning uden AWS-konto.
- [x] **Dataopbevaring:** Deltagerdata slettes efter hvert event — ingen opbevaring ud over sæsonen.
- [x] **Historik:** Anonyme nøgletal gemmes år for år; deltagerdata slettes (se Historik og nøgletal)
- [ ] **Vindere i historikken:** Må vindernes navne (eller fornavne) gemmes på tværs af år, eller kun anonyme tal?

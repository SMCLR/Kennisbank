---
id: sd-browser-cookies-popup-inloglus-sso
title: Eindeloze inloglus (redirect loop) in webapplicatie oplossen via cookies, profiel en InPrivate
category: servicedesk
subcategory: Browsers en webapps
description: Los een eindeloze inloglus bij zakelijke SSO-webapplicaties op door InPrivate te testen, cookies gericht te wissen en browserprofielen te controleren.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Microsoft Edge, Google Chrome, Entra ID SSO]
tags: [inloglus, redirect loop, cookies, SSO, InPrivate, incognito, browserprofiel, authenticatie, webapplicatie]
wp: [B1-K1-W2, B1-K1-W3]
related: [sd-browser-edge-profiel-werk-vs-prive, sd-browser-hard-refresh-sitegegevens-wissen, servicedesk-browser-traag-cache-extensies-profiel-diagnose]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker opent een zakelijke webapplicatie met Single Sign-On (SSO), maar de browser blijft heen en weer springen tussen het inlogscherm en de applicatie zonder ooit te laden. Met dit stappenplan stel je snel vast of de oorzaak zit in verlopen sessiecookies, geblokkeerde cookies van derden of een conflicterend browserprofiel, en herstel je de toegang zonder de hele browser te resetten.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Pagina flitst continu tussen `login.microsoftonline.com` en de webapp | Verlopen of beschadigde sessiecookie voor het domein | Test in InPrivate en wis cookies van het betreffende domein |
| Inloglus treedt alleen op in het normale venster, niet in InPrivate | Verouderde sessie, actief privéaccount of storende extensie | Controleer actief browserprofiel en wis gerichte sitegegevens |
| Melding over geblokkeerde cookies of `ERR_TOO_MANY_REDIRECTS` | Strenge trackingpreventie blokkeert noodzakelijke SSO-cookies | Controleer cookie-instellingen en voeg domein zo nodig toe aan toegestane sites |
| Inloglus treedt bij meerdere gebruikers en browsers tegelijk op | Centrale SSO-storing of verkeerde applicatieconfiguratie | Escaleer direct naar 2e lijn of applicatiebeheer met tijdstip en URL |

## Stappenplan

1. Laat de gebruiker een **InPrivate-venster** openen in Microsoft Edge (`Ctrl + Shift + N`) of een **Incognitovenster** in Google Chrome (`Ctrl + Shift + N`) en opnieuw inloggen op de webapplicatie.
2. Werkt het in InPrivate wel? Dan ligt het probleem lokaal in het browserprofiel (cookies, sessietoken of extensie) en niet bij het account of de server.
3. Ga in het normale browservenster naar de URL van de applicatie en klik op het **slotje** (of site-informatiepictogram) links in de adresbalk.
4. Kies **Cookies en sitegegevens** > **Cookies op het apparaat beheren** en verwijder de cookies voor zowel de webapplicatie als de identiteitsprovider (zoals `login.microsoftonline.com` of het zakelijke ADFS-domein).
5. Controleer in Edge via `edge://settings/privacy` of in Chrome via `chrome://settings/cookies` of cookies van derden niet volledig zijn geblokkeerd door een afwijkende gebruikerinstelling.
6. Sluit alle openstaande vensters van de browser volledig af en controleer desnoods of er geen achtergebleven browserproces draait voordat de gebruiker opnieuw test.

```powershell safe
# Controleer of er nog actieve Microsoft Edge-processen draaien na het sluiten van alle vensters
Get-Process -Name msedge -ErrorAction SilentlyContinue | Select-Object Name, Id, StartTime
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0814
Aanmelder        : L. Vermeer (HR)
Melding          : HR-portaal blijft herladen tussen Microsoft-inlogscherm en portaal.

Diagnose:
- Getest in Edge InPrivate (Ctrl+Shift+N): gebruiker logt zonder fouten in.
- Oorzaak: beschadigde sessiecookie in bestaand Edge-profiel na wachtwoordwijziging.

Uitgevoerde actie:
- Via adresbalk (site-informatie) cookies gewist voor hr.bedrijf.nl en login.microsoftonline.com.
- Edge volledig afgesloten en opnieuw gestart.
- Gebruiker opnieuw laten aanmelden met zakelijk account.

Resultaat:
- HR-portaal opent direct zonder redirect loop. Ticket afgesloten na akkoord gebruiker.
```

## Veelvoorkomende fouten

- **Direct de volledige browsergeschiedenis en alle wachtwoorden wissen:** Dit veroorzaakt onnodig ongemak voor de gebruiker terwijl gericht wissen van het domein voldoende is.
- **Alleen het tabblad sluiten zonder de browser te herstarten:** Sessiecookies in het geheugen kunnen blijven hangen zolang andere vensters of achtergrondprocessen openstaan.
- **Vergeten de cookies van de identiteitsprovider te wissen:** Alleen de cookies van de webapplicatie verwijderen lost een defect SSO-token op `login.microsoftonline.com` vaak niet op.

## Controle achteraf

Laat de gebruiker de browser één keer volledig sluiten, opnieuw openen en nogmaals naar de webapplicatie navigeren om te bevestigen dat SSO direct werkt zonder extra inloglus. Noteer in het ticket de exacte URL, of InPrivate direct werkte en welke domeincookies zijn gewist. Blijft de lus ook in InPrivate en bij een andere browser bestaan, escaleer dan naar de 2e lijn met tijdstip, gebruikersnaam en bij voorkeur een HAR-opname.

---
id: sd-browser-edge-profiel-werk-vs-prive
title: Werk- en privéprofiel scheiden in Microsoft Edge zodat zakelijke SSO niet botst
category: servicedesk
subcategory: Browsers en webapps
description: Scheid zakelijke en persoonlijke Microsoft-accounts in aparte Microsoft Edge-profielen om SSO-conflicten en verkeerde accountselecties te voorkomen.
kind: procedure
platform: Windows 11
difficulty: beginner
tech: [Microsoft Edge, Microsoft 365, Entra ID]
tags: [Edge, browserprofiel, werkprofiel, priveprofiel, SSO, Microsoft 365, synchronisatie, accountconflict]
wp: [B1-K1-W1, B1-K1-W2]
related: [sd-browser-cookies-popup-inloglus-sso, servicedesk-edge-chrome-wachtwoorden-bladwijzers-overzetten, outlook-links-openen-edge]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker in hetzelfde Microsoft Edge-profiel zowel met een persoonlijk Microsoft-account (zoals `@outlook.com` of `@hotmail.com`) als met een zakelijk Microsoft 365-account inlogt, ontstaan er regelmatig toegangsfouten in SharePoint, Teams en webapplicaties. Door werk en privé in afzonderlijke Edge-profielen te scheiden, blijven cookies, favorieten, wachtwoorden en SSO-tokens volledig gescheiden.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| SharePoint of OneDrive meldt dat het account geen toegang heeft tot de organisatie | Browser pakt automatisch een persoonlijk Microsoft-account uit hetzelfde profiel | Controleer het actieve Edge-profiel rechtsboven en maak een apart werkprofiel aan |
| Edge vraagt bij elke zakelijke link steeds welk account gekozen moet worden | Meerdere Microsoft-accounts actief binnen één profiel | Scheid het zakelijke account in een eigen Edge-profiel |
| Privébladwijzers en zakelijke favorieten lopen door elkaar | Profielsynchronisatie staat gekoppeld aan verkeerd account | Controleer synchronisatie-instellingen per profiel via `edge://settings/profiles` |
| Zakelijke links uit Outlook openen in het privéprofiel | Automatisch profiel wisselen is uitgeschakeld of standaardprofiel staat verkeerd | Stel het werkprofiel in als standaard voor externe links |

## Stappenplan

1. Open Microsoft Edge en klik rechtsboven op het **profielpictogram** om te zien met welk account het huidige profiel is aangemeld.
2. Ga naar `edge://settings/profiles` en controleer welke profielen aanwezig zijn en welk profiel is gekoppeld aan het zakelijke Microsoft 365-account.
3. Klik op **Profiel toevoegen** als er nog geen apart zakelijk profiel bestaat, en meld dit nieuwe profiel aan met het werkaccount (`gebruiker@organisatie.nl`).
4. Schakel bij het zakelijke profiel **Synchronisatie** in (indien toegestaan door organisatiebeleid) zodat zakelijke favorieten en instellingen veilig bewaard blijven.
5. Ga in `edge://settings/profiles/multiProfileSettings` naar **Profielvoorkeuren** en stel in dat externe links (bijvoorbeeld vanuit Outlook of Teams) standaard openen in het **werkprofiel**.
6. Schakel **Automatisch wisselen van profiel** in, zodat Edge bij het openen van zakelijke Microsoft 365-links automatisch overschakelt naar het werkprofiel.
7. Meld het persoonlijke Microsoft-account af op zakelijke tabbladen in het werkprofiel zodat er geen dubbele sessies achterblijven.

```text safe
Snelle controle in Microsoft Edge:
1. Adresbalk: edge://settings/profiles
   -> Controleer of Werk en Prive twee aparte profielen zijn.
2. Adresbalk: edge://settings/profiles/multiProfileSettings
   -> Standaardprofiel voor externe links: Werkprofiel
   -> Automatisch wisselen van profiel: Aan
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0829
Aanmelder        : J. de Vries (Projectbureau)
Melding          : Kan gedeelde SharePoint-map niet openen; krijgt melding dat account niet in de map staat.

Diagnose:
- In Edge was alleen Profiel 1 actief, aangemeld met een prive @outlook.com-account.
- Bij klikken op de SharePoint-link vanuit Outlook probeerde Edge met het priveaccount aan te melden.

Uitgevoerde actie:
- Nieuw Edge-profiel aangemaakt en aangemeld met j.devries@bedrijf.nl.
- Via edge://settings/profiles/multiProfileSettings het werkprofiel ingesteld voor externe links.
- SharePoint-link opnieuw geopend vanuit Outlook.

Resultaat:
- Link opent direct in het werkprofiel met zakelijke SSO. Gebruiker heeft toegang tot de map.
```

## Veelvoorkomende fouten

- **Het bestaande privéprofiel direct verwijderen:** Daarmee verliest de gebruiker lokale bladwijzers of opgeslagen gegevens; voeg liever eerst een apart werkprofiel toe.
- **Vergeten het standaardprofiel voor externe links in te stellen:** Dan blijven links vanuit Outlook alsnog openen in het laatst gebruikte privévenster.
- **Geen duidelijke naam of kleur geven aan het werkprofiel:** Gebruikers werken ongemerkt in het verkeerde venster als beide profielen er identiek uitzien.

## Controle achteraf

Laat de gebruiker een zakelijke link vanuit Outlook of Teams aanklikken terwijl het privéprofiel openstaat, en controleer dat Edge de link netjes in het werkprofiel opent. Leg in het ticket vast dat het werkprofiel is ingericht en wijs de gebruiker op het profielpictogram rechtsboven in Edge om vensters makkelijk te herkennen.

---
id: sd-browser-certificaatwaarschuwing-beoordelen
title: Browser toont 'Uw verbinding is niet privé': veilig beoordelen of het een storing of aanval is
category: servicedesk
subcategory: Browsers en webapps
description: Beoordeel een HTTPS-certificaatwaarschuwing gestructureerd op de servicedesk zonder onveilige uitzonderingen toe te staan.
kind: troubleshooting
platform: Windows 11
difficulty: gemiddeld
tech: [Microsoft Edge, Google Chrome, TLS/SSL]
tags: [certificaat, HTTPS, SSL, TLS, verbinding niet prive, NET::ERR_CERT, veiligheid, captive portal, proxy]
wp: [B1-K1-W2, B1-K1-W3]
related: [certificaat-ssl-fouten-diagnosepad, sd-browser-download-geblokkeerd-smartscreen, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een browser de melding **Uw verbinding is niet privé** toont, kan het gaan om een onschuldige oorzaak (zoals een verkeerde systeemklok, een verlopen intern certificaat of een openbare wifi-inlogpagina), maar ook om een vervalst certificaat of een man-in-the-middle-aanval. Met deze werkwijze beoordeel je de melding veilig op de servicedesk zonder gebruikers ooit blind op *Doorgaan (onveilig)* te laten klikken.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Melding verschijnt op vrijwel alle HTTPS-websites op één laptop | Systeemdatum of tijd van Windows staat verkeerd | Controleer en synchroniseer datum en tijd op de werkplek |
| Melding verschijnt direct na verbinden met hotel-, trein- of gastwifi | Captive portal onderschept HTTPS-verkeer voor inlogscherm | Open een niet-HTTPS portaladres of laat gebruiker via bedrijfs-VPN/hotspot werken |
| Melding verschijnt op één interne of externe zakelijke website bij meerdere gebruikers | Verlopen SSL-certificaat of ontbrekende tussenliggende CA op de server | Inspecteer certificaatdetails (vervaldatum en uitgever) en escaleer naar beheer |
| Uitgever van het certificaat is onbekend of komt niet overeen met het bedrijf/domein | Mogelijke SSL-inspectie door onbekende proxy of beveiligingsincident | Laat gebruiker NIET doorgaan en escaleer direct naar security/2e lijn |

## Stappenplan

1. Instrueer de gebruiker direct om **niet** op *Geavanceerd > Doorgaan naar website (onveilig)* te klikken zolang de oorzaak onbekend is.
2. Controleer eerst de **datum en tijd** van het Windows-apparaat, omdat een afwijkende klok geldige certificaten direct als ongeldig of verlopen markeert.
3. Laat de gebruiker op **Geavanceerd** klikken (alleen lezen, niet doorgaan) en noteer de exacte foutcode, zoals `NET::ERR_CERT_DATE_INVALID`, `NET::ERR_CERT_COMMON_NAME_INVALID` of `NET::ERR_CERT_AUTHORITY_INVALID`.
4. Klik op het pictogram **Niet veilig** in de adresbalk > **Certificaat is niet geldig** om de velden **Uitgegeven aan**, **Uitgegeven door** en **Geldig tot** te controleren.
5. Controleer of het probleem zich alleen op een extern netwerk (zoals thuis- of gastwifi) voordoet of ook op het bedrijfsnetwerk of via mobiele hotspot.
6. Verifieer op de werkplek met PowerShell of de Windows-tijd klopt en of het certificaat op de betreffende host daadwerkelijk is verlopen of door een onverwachte partij wordt aangeboden.

```powershell safe
# Controleer huidige systeemtijd en tijdzone op de werkplek
Get-Date
Get-TimeZone

# Controleer de tijdssynchronisatiestatus via Windows Time
w32tm /query /status
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0841
Aanmelder        : R. Koster (Inkoop)
Melding          : Leveranciersportaal geeft 'Uw verbinding is niet prive' in Microsoft Edge.

Diagnose:
- Foutcode in browser: NET::ERR_CERT_DATE_INVALID.
- Systeemtijd op laptop gecontroleerd: klopt (09-12-2026 10:15).
- Certificaatdetails bekeken: uitgegeven aan portaal.leverancier.nl, geldig tot 08-12-2026 23:59.
- Getest op eigen testwerkplek: identieke melding.

Uitgevoerde actie:
- Gebruiker geinstrueerd niet door te klikken naar de onveilige pagina.
- Vastgesteld dat het SSL-certificaat aan de zijde van de leverancier is verlopen.
- Melding met certificaatgegevens doorgezet naar leverancierscontact / applicatiebeheer.
```

## Veelvoorkomende fouten

- **De gebruiker adviseren om tijdelijk op 'Doorgaan (onveilig)' te klikken:** Hiermee omzeil je een cruciale beveiligingscontrole en kunnen inloggegevens worden onderschept.
- **Geen certificaatdetails (uitgever en vervaldatum) vastleggen:** Zonder deze velden kan de 2e lijn of security niet direct zien of het om een verlopen certificaat of een onderschepping gaat.
- **Alleen naar de browser kijken en de Windows-klok vergeten:** Vooral laptops die lang uit hebben gestaan of een lege CMOS-batterij hebben, tonen massaal certificaatfouten door een verkeerde datum.

## Escalatie en afronding

Is de oorzaak een verlopen certificaat op een eigen server of een ontbrekend zakelijk rootcertificaat? Escaleer dan naar de 2e lijn (Infrastructuur/Werkplekbeheer) met de exacte URL, foutcode en screenshot van de certificaatdetails. Vermoed je een onderschepping op een openbaar netwerk of een onbekende uitgever bij een zakelijke portal, laat de gebruiker de verbinding direct verbreken en meld dit bij het securityteam.

---
id: sd-browser-download-geblokkeerd-smartscreen
title: Bestand geblokkeerd door Microsoft Defender SmartScreen of Chrome Safe Browsing beoordelen
category: servicedesk
subcategory: Browsers en webapps
description: Beoordeel geblokkeerde browserdownloads op risico en herkomst voordat je een bestand vrijgeeft of escaleert naar security.
kind: procedure
platform: Windows 11
difficulty: gemiddeld
tech: [Microsoft Defender SmartScreen, Microsoft Edge, Google Chrome]
tags: [SmartScreen, Safe Browsing, download geblokkeerd, beveiliging, malware, bestandscontrole, Edge, Chrome]
wp: [B1-K1-W2, B1-K3-W2]
related: [sd-browser-certificaatwaarschuwing-beoordelen, oplossing-documenteren-escaleren, servicedesk-schermopname-foutmelding-uitvragen-gebruiker]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Microsoft Defender SmartScreen (in Edge) en Google Safe Browsing (in Chrome) blokkeren downloads die onbekend, ongeverifieerd of mogelijk schadelijk zijn. Op de servicedesk bellen gebruikers vaak met het verzoek om de melding "even weg te klikken". Met deze procedure beoordeel je eerst zorgvuldig of de download legitiem en veilig is voordat er vervolgstappen worden gezet.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Melding: *Bestand wordt niet vaak gedownload en kan gevaarlijk zijn* | Nieuw of weinig verspreid zakelijk bestand (bijv. export uit maatwerkportaal) zonder brede reputatie | Verifieer de exacte bron-URL, bestandsnaam en afzender bij de gebruiker |
| Melding: *Gevaarlijke download geblokkeerd* (rode waarschuwing) | URL of bestand staat bekend als malware of phishing | Bestand NIET behouden; waarschuw gebruiker en meld bij security |
| Uitvoerbaar bestand (`.exe`, `.msi`, `.zip`, `.iso`) geblokkeerd bij normale gebruiker | Beleidsbeperking of ongetekende software buiten goedgekeurde catalogus | Controleer of software via Bedrijfsportaal/Software Center beschikbaar is |
| Download geblokkeerd na klikken op link in onverwachte e-mail | Mogelijke phishing- of malwarecampagne | Laat niets openen en escaleer direct naar security met e-mailheaders en URL |

## Stappenplan

1. Vraag de gebruiker **waar** het bestand vandaan komt, **waarom** het nodig is en of de download verwacht werd (bijvoorbeeld een eigen export uit een bekend portaal versus een link uit een onverwachte e-mail).
2. Controleer de exacte **download-URL** in de downloadlijst van Edge (`Ctrl + J`) of Chrome (`Ctrl + J`). Let op spelfouten in domeinnamen (*typosquatting*) en onbekende bestandsextensies (zoals `.html`, `.iso`, `.lnk`, `.vbs` of dubbele extensies zoals `factuur.pdf.exe`).
3. Gaat het om software of een installatiebestand? Controleer of het pakket al goedgekeurd beschikbaar staat in het **Bedrijfsportaal (Intune)** of **Software Center**, zodat de gebruiker niets los hoeft te downloaden.
4. Is het een rode waarschuwing wegens bekende malware of phishing? Laat het bestand **definitief verwijderen** en sta nooit toe dat de gebruiker de blokkade omzeilt.
5. Betreft het een verwachte zakelijke download (bijvoorbeeld een nieuw gegenereerd rapport of intern hulpmiddel) met alleen een reputatiemelding, verifieer dan eerst of de organisatie een goedkeurings- of scanproces heeft via de 2e lijn of security.
6. Als het bestand al op schijf staat maar geblokkeerd wordt geopend, controleer de SHA256-hash en digitale handtekening veilig via PowerShell zonder het bestand uit te voeren.

```powershell safe
# Controleer hash en digitale handtekening van een gedownload bestand zonder het uit te voeren
$bestand = "C:\Users\gebruiker\Downloads\voorbeeld.msi"
Get-FileHash -Path $bestand -Algorithm SHA256
Get-AuthenticodeSignature -FilePath $bestand | Format-List Status, SignerCertificate
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0853
Aanmelder        : M. Hendriks (Financien)
Melding          : Edge blokkeert download van SEPA-exporttool uit bankportaal via SmartScreen.

Diagnose:
- Gecontroleerd via Edge Downloads (Ctrl+J): bron-URL is officiele zakelijke bankomgeving.
- Melding was reputatiewaarschuwing ('wordt niet vaak gedownload'), geen rode malwaremelding.
- Bestand is een .msi-installatiepakket waarvoor standaardgebruikers toch geen installatierechten hebben.

Uitgevoerde actie:
- Gebruiker geinstrueerd de losse download te verwijderen.
- Gecontroleerd in Bedrijfsportaal: goedgekeurde versie van de banktool is intern beschikbaar.
- Installatie via Bedrijfsportaal gestart en succesvol afgerond.
```

## Veelvoorkomende fouten

- **Gebruikers standaard leren hoe ze SmartScreen kunnen omzeilen:** Dit verhoogt de kans dat zij later ook een echte malware-download handmatig toestaan.
- **Alleen naar de bestandsnaam kijken zonder de extensie of bron-URL te controleren:** Aanvallers vermommen uitvoerbare bestanden regelmatig als PDF- of Word-documenten.
- **SmartScreen of Safe Browsing uitschakelen in de browserinstellingen:** Dit is een ernstig beveiligingsrisico en druist in tegen het organisatiebeleid.

## Escalatie en afronding

Bij twijfel over de veiligheid van een geblokkeerd bestand geldt altijd: **niet vrijgeven, maar escaleren** naar het securityteam of de 2e lijn. Voeg in het ticket altijd de volledige bron-URL, bestandsnaam, exacte waarschuwingstekst en (indien al gedownload) de SHA256-hash toe.

---
id: sd-browser-extensie-veroorzaakt-storing
title: Webapplicatie werkt niet goed door browserextensie (adblocker, wachtwoordplugin): testen in InPrivate
category: servicedesk
subcategory: Browsers en webapps
description: Spoor storende browserextensies snel op via een InPrivate-test en schakel de boosdoener gericht uit zonder het hele browserprofiel te verliezen.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Microsoft Edge, Google Chrome, Browserextensies]
tags: [extensie, invoegtoepassing, adblocker, wachtwoordmanager, InPrivate, incognito, webapplicatie, storing]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-browser-traag-cache-extensies-profiel-diagnose, sd-browser-cookies-popup-inloglus-sso, sd-browser-hard-refresh-sitegegevens-wissen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Browserextensies zoals adblockers, privacytools, vertaalplugins en wachtwoordmanagers grijpen direct in op de HTML-code en scripts van webpagina's. Daardoor kunnen knoppen in een ERP-portaal niet reageren, formulieren leeg blijven of invoervelden worden overschreven. Met deze methode isoleer je binnen enkele minuten of een extensie de oorzaak is en herstel je de werking van de webapplicatie.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Knoppen, menu's of betaal-/verzendschermen laden niet in een webapp | Adblocker of scriptblocker blokkeert noodzakelijke scripts | Test in InPrivate en schakel adblocker uit voor het zakelijke domein |
| Formuliervelden worden automatisch gevuld met verkeerde gegevens | Wachtwoordmanager of autofill-extensie herkent het formulier verkeerd | Schakel autofill voor deze site uit of deactiveer de extensie tijdelijk |
| Pagina lay-out verspringt of tekst verandert onverwacht | Vertaalextensie, donkere-modusplugin of leesmodus-extensie past CSS/DOM aan | Schakel de betreffende extensie uit via `edge://extensions` of `chrome://extensions` |
| Onbekende pop-ups of omleidingen naar vreemde zoekmachines | Ongewenste of malafide browserextensie geinstalleerd | Verwijder extensie direct en controleer met security/antivirus |

## Stappenplan

1. Laat de gebruiker de webapplicatie openen in een **InPrivate-venster** (Edge) of **Incognitovenster** (Chrome) met `Ctrl + Shift + N`. Standaard staan extensies hierin uitgeschakeld.
2. Werkt de webapplicatie in InPrivate probleemloos? Dan is een extensie of profielgegeven zeer waarschijnlijk de oorzaak.
3. Open het extensieoverzicht via `edge://extensions` (Edge) of `chrome://extensions` (Chrome).
4. Controleer of er extensies tussen staan die de optie *Toestaan in InPrivate* hebben ingeschakeld; houd daar rekening mee tijdens het testen.
5. Schakel alle niet-essentiële extensies tijdelijk uit, herlaad de webapplicatie in het normale venster en test opnieuw.
6. Schakel extensies één voor één (of per groep) weer in tot het probleem terugkeert, zodat je exact weet welke extensie de storing veroorzaakt.
7. Kies daarna de beste oplossing: stel voor een goedgekeurde extensie een **site-uitzondering** in voor het zakelijke domein, of verwijder een onnodige/niet-goedgekeurde extensie volledig.

```text safe
Snelle controlepaden voor extensies:
- Microsoft Edge : edge://extensions
- Google Chrome  : chrome://extensions

Let bij elke extensie op:
1. Staat de extensie op de goedgekeurde lijst van de organisatie?
2. Heeft de extensie toegang tot 'Op alle sites' terwijl dat niet nodig is?
3. Verdwijnt het probleem zodra de extensie op 'Uit' staat?
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0867
Aanmelder        : T. Bakker (Klantenservice)
Melding          : Kan geen nieuwe zaak opslaan in CRM-webportaal; knop 'Opslaan' reageert niet.

Diagnose:
- Getest in Edge InPrivate: knop 'Opslaan' werkt direct.
- Extensies bekeken via edge://extensions: drie actieve extensies (wachtwoordplugin, adblocker, vertaaltool).
- Na uitschakelen van de adblocker reageerde het CRM-formulier direct weer normaal.

Uitgevoerde actie:
- Zakelijk CRM-domein toegevoegd aan de uitzonderingenlijst van de adblocker.
- Overbodige prive-vertaalextensie in overleg met gebruiker verwijderd.
- CRM-pagina herladen en testzaak succesvol opgeslagen.
```

## Veelvoorkomende fouten

- **Vergeten dat sommige extensies ook in InPrivate actief kunnen staan:** Als een gebruiker eerder *Toestaan in InPrivate* heeft aangevinkt, geeft de InPrivate-test een vertekend beeld.
- **De pagina na het uitschakelen van een extensie niet herladen:** De eerder aangepaste pagina blijft in het tabblad actief tot je ververst.
- **Verdachte of onbekende extensies alleen uitschakelen in plaats van verwijderen:** Ongewenste extensies kunnen gebruikersdata uitlezen en moeten direct worden verwijderd en zo nodig gemeld.

## Controle achteraf

Laat de gebruiker de oorspronkelijke handeling in het normale browservenster volledig uitvoeren (bijvoorbeeld een formulier invullen en opslaan). Leg in het ticket vast welke extensie de storing veroorzaakte en of deze is verwijderd of voorzien van een site-uitzondering. Zie je dezelfde niet-goedgekeurde extensie bij meerdere werkplekken terug, meld dit dan bij Werkplekbeheer voor centraal browserbeleid.

---
id: sd-browser-hard-refresh-sitegegevens-wissen
title: Webapplicatie toont fout na update: hard refresh (Ctrl+F5) en gericht sitegegevens wissen
category: servicedesk
subcategory: Browsers en webapps
description: Los weergave- en scriptfouten na een update van een webapplicatie op door een hard refresh uit te voeren en gericht sitegegevens te wissen.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Microsoft Edge, Google Chrome, Browsercache]
tags: [hard refresh, Ctrl+F5, cache, sitegegevens, webapplicatie, update, localStorage, service worker]
wp: [B1-K1-W2, B1-K1-W3]
related: [sd-browser-cookies-popup-inloglus-sso, sd-browser-extensie-veroorzaakt-storing, servicedesk-browser-traag-cache-extensies-profiel-diagnose]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een release of onderhoudsvenster van een webapplicatie laden browsers soms nog oude JavaScript-, CSS- of cachebestanden vanaf de lokale schijf. De gebruiker ziet dan een half geladen scherm, een verouderde knop of een vage foutmelding. Met een hard refresh en het gericht wissen van sitegegevens voor dat ene domein los je dit snel op zonder de hele browsercache of andere ingelogde sessies te wissen.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Pagina toont oude lay-out of ontbrekende knoppen direct na een applicatie-update | Browser laadt verouderde CSS- of JS-bestanden uit de lokale cache | Voer een hard refresh uit (`Ctrl + F5` of `Ctrl + Shift + R`) |
| Hard refresh helpt niet; witte pagina of JavaScript-fout blijft terugkomen | Verouderde `Local Storage`, `IndexedDB` of actieve `Service Worker` van de webapp | Wis gericht de sitegegevens voor dit ene domein via DevTools (F12) |
| Fout treedt niet op in InPrivate, maar wel telkens in het normale venster | Corrupte lokale opslag voor de site in het gebruikersprofiel | Wis sitegegevens voor het domein en herlaad de pagina |
| Zelfde fout treedt ook op in InPrivate bij meerdere gebruikers | Fout in de nieuwe release op de server | Escaleer direct naar applicatiebeheer met foutmelding en tijdstip |

## Stappenplan

1. Laat de gebruiker op de geopende webapplicatie eerst een **hard refresh** uitvoeren met `Ctrl + F5` of `Ctrl + Shift + R`.
2. Helpt een hard refresh niet? Open dan de ontwikkelaarshulpmiddelen met **F12** (in Edge of Chrome).
3. Klik met de **rechtermuisknop** op de knop **Vernieuwen** naast de adresbalk (dit menu verschijnt alleen wanneer F12 openstaat) en kies **Cache leegmaken en geforceerd vernieuwen**.
4. Blijft de fout bestaan? Ga binnen het F12-venster naar het tabblad **Toepassing** (*Application*).
5. Klik links op **Opslag** (*Storage*) en klik op de knop **Sitegegevens wissen** (*Clear site data*). Hiermee verwijder je voor alleen deze website de cache, cookies, `Local Storage`, `IndexedDB` en geregistreerde service workers.
6. Sluit het F12-venster, herlaad de pagina en laat de gebruiker opnieuw inloggen op de webapplicatie.

```text safe
Stappen in Edge / Chrome voor gericht wissen (zonder andere sites te raken):
1. Open de webapplicatie en druk op F12 (DevTools).
2. Ga naar tabblad: Toepassing (Application) > Opslag (Storage).
3. Controleer dat 'inclusief cookies van derden' zo nodig is aangevinkt.
4. Klik op: Sitegegevens wissen (Clear site data).
5. Sluit F12 en druk op F5 om schoon te herladen.
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0879
Aanmelder        : E. Smit (Planning)
Melding          : Na nachtelijke update van het roosterportaal blijft het overzicht wit.

Diagnose:
- Normale F5 en Ctrl+F5 hielpen niet.
- In InPrivate laadde het roosterportaal wel volledig.
- Via F12 > Application > Storage bleek een oude service worker en lokale cache actief.

Uitgevoerde actie:
- Via F12 > Application > Storage gekozen voor 'Sitegegevens wissen' voor rooster.bedrijf.nl.
- DevTools gesloten, pagina herladen en opnieuw aangemeld met SSO.

Resultaat:
- Nieuwe versie van het roosterportaal laadt direct en volledig. Andere openstaande webapps bleven ingelogd.
```

## Veelvoorkomende fouten

- **Direct alle browsergegevens voor 'Gehele periode' wissen:** Hierdoor wordt de gebruiker overal uitgelogd en verdwijnen soms handige instellingen van andere webapplicaties.
- **Alleen op de gewone knop Vernieuwen (F5) klikken:** Een normale herlading hergebruikt vaak gecachete bestanden en een actieve service worker.
- **Niet eerst in InPrivate controleren:** Als de update aan de serverkant kapot is, verspil je tijd met lokaal cache wissen terwijl applicatiebeheer direct ingeschakeld moet worden.

## Controle achteraf

Controleer samen met de gebruiker of het nieuwe scherm en de belangrijkste functies na het opnieuw inloggen foutloos werken. Noteer in het ticket dat het een cache- of sitegegevensprobleem na een update betrof. Komen er meerdere soortgelijke meldingen binnen na dezelfde release, geef dit dan door aan applicatiebeheer zodat zij de cache-headers kunnen verbeteren of een korte instructie naar gebruikers kunnen sturen.

---
id: sd-browser-camera-microfoon-toestemming-web
title: Browser-vergadering (Teams/Zoom/Meet in browser) heeft geen camera of microfoon: siterechten herstellen
category: servicedesk
subcategory: Browsers en webapps
description: Herstel geblokkeerde camera- en microfoonrechten in Microsoft Edge of Chrome wanneer een gebruiker niet zichtbaar of hoorbaar is in een browser-vergadering.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Microsoft Edge, Google Chrome, Windows 11]
tags: [camera, microfoon, siterechten, Teams web, Google Meet, Zoom, privacy, vergadering, browser]
wp: [B1-K1-W2, B1-K1-W3]
related: [windows-camera-app-toegang, windows-microfoon-app-toegang, sd-browser-popup-blokkering-erp-portaal]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Steeds vaker nemen gebruikers deel aan een externe vergadering via de browser, zoals Microsoft Teams Web, Google Meet of Zoom in de browser. Als camera of microfoon daar niet werken terwijl ze in de desktop-app wel functioneren, ligt de oorzaak meestal bij geweigerde siterechten, een verkeerde apparaatkeuze in de vergadering of Windows-privacyrechten voor browsers.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Browser toont doorgestreept camera- of microfoonicoon in de adresbalk | Gebruiker heeft eerder op *Blokkeren* geklikt bij de sitetoestemming | Zet camera en microfoon op *Toestaan* via het site-informatiepictogram |
| Rechten in browser staan op *Toestaan*, maar camera blijft zwart | Andere app (bijv. Teams desktop) houdt de camera bezet of fysieke schuif zit dicht | Sluit andere vergaderapps en controleer privacyschuifje op laptop |
| Gebruiker is niet hoorbaar, maar microfoon is niet geblokkeerd | Verkeerde invoerbron gekozen (bijv. dock of monitor i.p.v. headset) | Selecteer de juiste microfoon in de vergaderinstellingen en Windows-geluid |
| Geen enkele browser kan camera of microfoon gebruiken | Windows-privacyinstelling blokkeert toegang voor bureaublad-apps | Controleer Windows-instellingen onder *Privacy en beveiliging* |

## Stappenplan

1. Controleer eerst of er een **fysiek privacyschuifje** op de webcam of een **hardware-muteknop** op de headset of het toetsenbord is ingeschakeld.
2. Klik in de browser (op het tabblad van de vergadering) op het **slotje** of het **site-informatiepictogram** links in de adresbalk.
3. Controleer de machtigingen voor **Camera** en **Microfoon** en zet beide op **Toestaan**. Herlaad daarna het tabblad zodat de nieuwe rechten actief worden.
4. Controleer de globale browserinstellingen via `edge://settings/content/camera` en `edge://settings/content/microphone` (of in Chrome via `chrome://settings/content/camera` en `chrome://settings/content/microphone`) om te zien of het juiste standaardapparaat is gekozen en of de site niet in de lijst *Niet toegestaan* staat.
5. Controleer in Windows 11 via **Instellingen > Privacy en beveiliging > Camera** en **Microfoon** of *Cameratoegang*, *Microfoontoegang* en *Bureaublad-apps toegang geven* aanstaan.
6. Sluit eventueel andere openstaande vergaderapps (zoals de Teams-desktopclient) af als de camera meldt dat deze al in gebruik is.

```powershell safe
# Controleer of camera- en audio-apparaten correct door Windows worden herkend
Get-PnpDevice -Class Camera, AudioEndpoint -Status OK | Select-Object Class, FriendlyName, Status
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0892
Aanmelder        : K. Janssen (Communicatie)
Melding          : Kan camera en microfoon niet aanzetten in Google Meet in Microsoft Edge.

Diagnose:
- In Teams desktop werken camera en headset normaal; hardware en Windows-rechten zijn in orde.
- In Edge stond meet.google.com op 'Blokkeren' voor zowel camera als microfoon.

Uitgevoerde actie:
- Via site-informatie in de adresbalk Camera en Microfoon gewijzigd naar 'Toestaan'.
- Tabblad herladen en in Google Meet de Jabra-headset gekozen als standaardmicrofoon.

Resultaat:
- Beeld en geluid werken direct in de browser-vergadering.
```

## Veelvoorkomende fouten

- **Vergeten het tabblad te herladen na het aanpassen van de siterechten:** Zonder herladen pakt een lopende webvergadering de gewijzigde machtiging vaak niet op.
- **Alleen in de browser kijken terwijl Teams desktop de camera vasthoudt:** Windows staat bij veel webcams maar één actieve videostream tegelijk toe.
- **De juiste headset niet selecteren in de browser zelf:** Zowel Windows als de browser kunnen een ander standaardapparaat hebben gekozen na het aansluiten van een docking station.

## Controle achteraf

Laat de gebruiker de testweergave of pre-join-pagina van de vergadering openen en controleer dat zowel het camerabeeld als de microfoon-uitslag zichtbaar reageren. Noteer in het ticket of het probleem in de siterechten, apparaatselectie of Windows-privacyinstellingen zat.

---
id: sd-browser-popup-blokkering-erp-portaal
title: Rapport of factuur opent niet in ERP/HR-portaal door pop-upblokkering: uitzondering instellen
category: servicedesk
subcategory: Browsers en webapps
description: Verhelp geblokkeerde rapporten, facturen of inlogvensters in zakelijke webportalen door gericht een pop-upuitzondering in te stellen.
kind: procedure
platform: Windows 11
difficulty: beginner
tech: [Microsoft Edge, Google Chrome, Webportalen]
tags: [pop-up, pop-upblokkering, ERP, HR-portaal, factuur, rapport, uitzondering, omleiding, Edge, Chrome]
wp: [B1-K1-W1, B1-K1-W2]
related: [sd-browser-camera-microfoon-toestemming-web, sd-browser-standaardbrowser-links-instellen, sd-browser-extensie-veroorzaakt-storing]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel zakelijke ERP-, HR- en financiële portalen openen rapporten, PDF-facturen of printvoorbeelden automatisch in een nieuw pop-upvenster. Omdat Microsoft Edge en Google Chrome pop-ups standaard blokkeren, lijkt het voor de gebruiker alsof de knop niets doet. Door alleen voor het betrouwbare zakelijke domein een uitzondering in te stellen, herstel je de werking zonder de algemene pop-upbeveiliging uit te zetten.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Klik op *Toon factuur* of *Exporteer rapport* doet niets; klein pictogram verschijnt rechts in adresbalk | Standaard pop-upblokkering van de browser blokkeert het nieuwe venster | Klik op het pop-uppictogram en kies *Pop-ups en omleidingen altijd toestaan* voor deze site |
| Venster opent alleen de eerste keer niet, of PDF-download start niet automatisch | Blokkering van automatische downloads of omleidingen voor het domein | Controleer zowel *Pop-ups en omleidingen* als *Automatische downloads* in site-instellingen |
| Pop-ups staan toegestaan in browser, maar rapport opent nog steeds niet | Adblocker-extensie blokkeert het pop-upvenster of script | Test in InPrivate en stel uitzondering in de extensie in |
| Gebruiker kan de instelling niet wijzigen (grijs veld met koffericoon) | Browserbeleid wordt centraal beheerd via Intune of Group Policy | Escaleer naar Werkplekbeheer om het zakelijke domein aan de policy-allowlist toe te voegen |

## Stappenplan

1. Laat de gebruiker nogmaals op de knop voor het rapport of de factuur klikken en kijk direct naar de **rechterkant van de adresbalk**.
2. Zie je het pictogram **Pop-up geblokkeerd** (een klein venster met een rood kruisje)? Klik daarop.
3. Selecteer **Pop-ups en omleidingen van [https://domein] altijd toestaan** en klik op **Gereed**.
4. Verschijnt het pictogram niet of wil je het domein handmatig controleren? Open dan de instellingen voor pop-ups direct via de adresbalk:
   - Microsoft Edge: `edge://settings/content/popups`
   - Google Chrome: `chrome://settings/content/popups`
5. Klik onder **Toestaan** op **Toevoegen** en vul het zakelijke domein in (bijvoorbeeld `[*.]erp.bedrijf.nl` of de exacte portal-URL).
6. Controleer bij portalen die meerdere bestanden achter elkaar openen ook `edge://settings/content/automaticDownloads` (of `chrome://settings/content/automaticDownloads`) en sta automatische downloads voor het domein toe als die worden geblokkeerd.
7. Herlaad het portaal en laat de gebruiker het rapport of de factuur opnieuw openen.

```text safe
Overzicht instelpagina's per browser:
- Edge pop-ups              : edge://settings/content/popups
- Edge automatische downloads: edge://settings/content/automaticDownloads
- Chrome pop-ups            : chrome://settings/content/popups
- Chrome automatische downloads: chrome://settings/content/automaticDownloads

Let op: Zet de hoofdoptie 'Geblokkeerd (aanbevolen)' NOOIT globaal uit; voeg altijd alleen het zakelijke domein toe onder 'Toestaan'.
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0904
Aanmelder        : P. de Groot (Administratie)
Melding          : Kan geen PDF-facturen openen vanuit het ERP-portaal; knop reageert niet.

Diagnose:
- Bij klikken op 'Factuur tonen' verscheen rechts in de adresbalk van Edge het meldingicoon voor geblokkeerde pop-ups.

Uitgevoerde actie:
- Via het pop-uppictogram gekozen voor 'Pop-ups en omleidingen van https://erp.bedrijf.nl altijd toestaan'.
- Pagina ververst en factuur opnieuw geopend.

Resultaat:
- Factuur opent direct in een nieuw venster en kan worden opgeslagen en afgedrukt.
```

## Veelvoorkomende fouten

- **De pop-upblokkering volledig uitschakelen voor alle websites:** Dit stelt de gebruiker bloot aan ongewenste advertenties en misleidende pop-ups op externe websites.
- **Alleen het hoofddomein toevoegen terwijl rapporten vanaf een subdomein komen:** Gebruik zo nodig het exacte rapport-subdomein (bijvoorbeeld `reports.erp.bedrijf.nl`) dat in de blokkeringsmelding staat.
- **Geen melding maken bij Werkplekbeheer als het veld beleidsmatig is vergrendeld:** Als meerdere medewerkers hetzelfde zakelijke portaal gebruiken, hoort het domein centraal in het browserbeleid te staan.

## Controle achteraf

Laat de gebruiker minstens twee verschillende rapporten of facturen openen om te controleren dat zowel het eerste venster als vervolgdownloads probleemloos werken. Noteer het toegestane domein in het ticket en geef het bij terugkerende meldingen door aan Werkplekbeheer voor centrale uitrol via browserbeleid.

---
id: sd-browser-har-bestand-opnemen-escalatie
title: Netwerkverkeer vastleggen in een HAR-bestand (F12) voor escalatie naar de 2e lijn (zonder wachtwoorden)
category: servicedesk
subcategory: Browsers en webapps
description: Neem een bruikbare HAR-opname op via de browser-DevTools zodat 2e lijn en applicatiebeheer HTTP-fouten en redirects direct kunnen analyseren.
kind: procedure
platform: Windows 11
difficulty: gemiddeld
tech: [Microsoft Edge, Google Chrome, DevTools]
tags: [HAR, F12, DevTools, netwerkverkeer, escalatie, HTTP-fout, troubleshooting, privacy, 2e lijn]
wp: [B1-K1-W2, B1-K1-W3]
related: [oplossing-documenteren-escaleren, servicedesk-schermopname-foutmelding-uitvragen-gebruiker, sd-browser-cookies-popup-inloglus-sso]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij complexe storingen in webapplicaties — zoals HTTP 500-fouten, mislukte API-calls, onverklaarbare redirects of trage laadtijden — heeft de 2e lijn of applicatiebeheer vaak meer nodig dan alleen een screenshot. Met een **HAR-bestand** (*HTTP Archive*) leg je alle netwerkverzoeken, statuscodes en laadtijden vanuit de browser vast. Omdat een HAR-bestand ook gevoelige gegevens zoals sessiecookies en formulierinvoer kan bevatten, leer je hier hoe je de opname veilig en schoon vastlegt.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| 2e lijn kan storing in webapplicatie niet reproduceren op eigen werkplek | Gebruikersspecifieke sessie, API-fout of netwerkpad | Maak een HAR-opname tijdens exacte reproductie van de fout |
| Fout verdwijnt uit het Netwerk-tabblad zodra de pagina doorstuurt | Optie *Logboek behouden* (*Preserve log*) stond uit | Vink *Logboek behouden* aan voordat je reproduceert |
| Webapp lijkt traag maar toont geen zichtbare foutmelding | Achterliggende XHR/Fetch-call faalt of krijgt time-out | Neem HAR op en bekijk rode statuscodes (`4xx`/`5xx`) en lange wachttijden |
| HAR-bestand bevat gevoelige sessietokens of ingevoerde wachtwoorden | Standaard HAR-export bevat request- en responseheaders | Gebruik moderne *sanitized* export (zonder gevoelige data) en neem bij voorkeur geen wachtwoordinvoer op |

## Stappenplan

1. Open het problematische tabblad in Microsoft Edge of Google Chrome en open **DevTools** met `F12` (of `Ctrl + Shift + I`).
2. Ga naar het tabblad **Netwerk** (*Network*).
3. Controleer dat de rode opnameknop actief is en vink de opties **Logboek behouden** (*Preserve log*) en **Cache uitschakelen** (*Disable cache*) aan.
4. Klik op het pictogram **Netwerklogboek wissen** (cirkel met streep) om oude verzoeken te verwijderen voordat je begint.
5. Laat de gebruiker de fout **exact reproduceren**. Probeer, als de fout pas na het inloggen optreedt, het aanmelden al vóór de opname te doen zodat het wachtwoord niet in de opname terechtkomt.
6. Klik na het optreden van de fout op de knop **HAR exporteren** (pijl omlaag in de werkbalk van het Netwerk-tabblad). In moderne versies van Edge en Chrome verwijdert standaard export gevoelige headers zoals cookies en autorisatietokens; kies **niet** voor *Export HAR (with sensitive data)* tenzij security of de 2e lijn hier expliciet via een beveiligd kanaal om vraagt.
7. Sla het `.har`-bestand lokaal op met ticketnummer en tijdstip, voeg het toe aan het ticket in TOPdesk (nooit via onbeveiligde externe e-mail) en verwijder het lokale bestand na overdracht van de werkplek.

```text safe
Checklist voor een bruikbare HAR-escalatie:
1. F12 > Netwerk (Network)
2. Aanvinken: Logboek behouden (Preserve log) + Cache uitschakelen (Disable cache)
3. Logboek wissen > Fout reproduceren > Stoppen > HAR exporteren (standaard, zonder gevoelige data)
4. In ticket vermelden:
   - Exact tijdstip van reproductie (inclusief seconden/tijdzone)
   - Gebruikersnaam / UPN en browser + versie
   - Exacte URL en zichtbare foutmelding of screenshot
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0918
Escalatie naar   : 2e lijn - Applicatiebeheer ERP
Samenvatting     : Gebruiker krijgt witte foutpagina bij indienen declaratie (HTTP 502 op /api/v2/expenses).

Uitgevoerde 1e-lijnsstappen:
- Getest in Edge InPrivate en Chrome: probleem reproduceert identiek.
- Sitegegevens gewist en getest op ander netwerk: geen verschil.

Bijlagen en bewijs:
- M2612-0918-erp-declaratie-20261209-1422.har (geexporteerd zonder gevoelige headers)
- Screenshot van foutmelding op 09-12-2026 om 14:22 CET
- Browser: Microsoft Edge (werkprofiel), gebruiker: a.mulder@bedrijf.nl

Verzoek:
- Graag serverlogs en API-gateway rond 14:22 CET controleren op HTTP 502 bij POST /api/v2/expenses.
```

## Veelvoorkomende fouten

- **Vergeten *Logboek behouden* aan te vinken:** Bij een redirect of inloglus wordt het netwerklogboek direct leeggemaakt, waardoor de relevante fout ontbreekt in het HAR-bestand.
- **Een HAR-bestand met gevoelige data via reguliere e-mail versturen:** Sessiecookies en tokens in een ongeschoonde HAR kunnen worden gebruikt om een sessie over te nemen; deel HAR-bestanden alleen via het ticketsysteem of beveiligde interne opslag.
- **Een opname van tien minuten maken met tientallen tabbladen:** Hoe korter en gerichter de reproductie, hoe sneller de 2e lijn de fout vindt.

## Escalatie en afronding

Controleer voordat je het ticket doorzet of het HAR-bestand niet leeg is, of het exacte tijdstip van de fout in het ticket staat en of het tijdelijke `.har`-bestand van de gebruikerslaptop is verwijderd. Informeer de gebruiker dat de 2e lijn de technische opname verder onderzoekt.

---
id: sd-browser-standaardbrowser-links-instellen
title: Standaardbrowser en PDF-weergave correct instellen in Windows 11
category: servicedesk
subcategory: Browsers en webapps
description: Stel de gewenste standaardbrowser en PDF-koppeling in Windows 11 juist in zodat links en PDF-bestanden altijd in het juiste programma openen.
kind: procedure
platform: Windows 11
difficulty: beginner
tech: [Windows 11, Microsoft Edge, Google Chrome]
tags: [standaardbrowser, PDF, standaard-apps, bestandskoppeling, Windows 11, Edge, Chrome, links openen]
wp: [B1-K1-W1, B1-K1-W2]
related: [windows-bestandstype-verkeerde-app, outlook-links-openen-edge, sd-browser-edge-profiel-werk-vs-prive]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Windows 11 openen weblinks en PDF-bestanden soms onverwacht in de verkeerde browser of in Edge in plaats van Adobe Acrobat (of andersom). Gebruikers merken dit vooral wanneer ze op een link in Outlook klikken of een PDF-bijlage openen. Met deze procedure stel je de standaardbrowser en PDF-weergave netjes in en controleer je of Windows, Outlook of organisatiebeleid de keuze overschrijft.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Links uit documenten openen in Edge terwijl Chrome gewenst is | `HTTP`- en `HTTPS`-protocollen staan nog gekoppeld aan Edge | Stel Chrome in als standaardbrowser via *Instellingen > Apps > Standaard-apps* |
| Alleen links vanuit Outlook of Teams openen nog in Edge | Eigen linkinstelling binnen Outlook/Teams staat op *Microsoft Edge* | Pas de instelling *Hyperlinks openen in* aan in Outlook of Teams |
| PDF-bestanden openen in browser in plaats van Adobe Acrobat Reader | Bestandskoppeling `.pdf` staat op Edge of Chrome | Wijzig de standaard-app voor `.pdf` naar Adobe Acrobat Reader |
| PDF opent als download in plaats van direct in de browser | Browserinstelling *PDF-bestanden altijd downloaden* staat ingeschakeld | Controleer `edge://settings/content/pdfDocuments` of `chrome://settings/content/pdfDocuments` |

## Stappenplan

1. Open in Windows 11 **Instellingen** (`Win + I`) en ga naar **Apps > Standaard-apps**.
2. Zoek in de lijst naar de gewenste browser (bijvoorbeeld **Microsoft Edge** of **Google Chrome**) en klik erop.
3. Klik bovenaan op de knop **Als standaard instellen** om direct de belangrijkste webprotocollen (`HTTP`, `HTTPS`, `.htm`, `.html`) aan deze browser te koppelen.
4. Controleer voor PDF-bestanden apart het bestandstype `.pdf` via het zoekvak **Een bestandstype of koppelingstype invoeren** bovenaan in *Standaard-apps*.
5. Klik op `.pdf` en kies het gewenste programma (bijvoorbeeld **Adobe Acrobat Reader** voor bewerken/ondertekenen of **Microsoft Edge** voor snelle weergave).
6. Openen links vanuit Outlook nog steeds in Edge terwijl Chrome de standaardbrowser is? Ga in Outlook naar **Bestand > Opties > Geavanceerd** (of in nieuwe Outlook naar **Instellingen > Algemeen**) en wijzig de optie voor het openen van hyperlinks naar **Standaardbrowser**.
7. Controleer bij problemen met PDF-weergave binnen de browser de instelling `edge://settings/content/pdfDocuments` (Edge) of `chrome://settings/content/pdfDocuments` (Chrome) en zet *PDF-bestanden altijd downloaden* uit als gebruikers PDF's direct in de browser willen bekijken.

```cmd safe
:: Controleer de huidige bestandskoppeling voor .pdf vanuit een opdrachtprompt
assoc .pdf
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0931
Aanmelder        : N. Vos (Juridische Zaken)
Melding          : PDF-contracten openen na Windows 11-migratie in Edge in plaats van Adobe Acrobat.

Diagnose:
- Standaard-app voor .pdf stond na migratie op Microsoft Edge.
- Gebruiker heeft Adobe Acrobat nodig voor digitale handtekeningen.

Uitgevoerde actie:
- Via Instellingen > Apps > Standaard-apps gezocht op .pdf.
- Standaard-app voor .pdf gewijzigd van Microsoft Edge naar Adobe Acrobat.
- Bestaand PDF-document op bureaublad en bijlage uit Outlook getest.

Resultaat:
- PDF-bestanden openen weer direct in Adobe Acrobat; weblinks blijven zoals gewenst in Edge openen.
```

## Veelvoorkomende fouten

- **Vergeten dat Outlook een eigen browserinstelling heeft:** Zelfs als Chrome in Windows 11 als standaardbrowser staat ingesteld, kan Outlook links blijven openen in Edge tot de Outlook-optie is aangepast.
- **Alleen op *Als standaard instellen* klikken bij Chrome en verwachten dat `.pdf` automatisch naar Acrobat gaat:** De PDF-koppeling moet apart op het bestandstype `.pdf` worden gecontroleerd.
- **Geen rekening houden met centraal Intune- of GPO-beleid:** Als de standaardkoppeling na elke herstart terugspringt, wordt deze vermoedelijk afgedwongen via beleid en moet Werkplekbeheer worden geraadpleegd.

## Controle achteraf

Laat de gebruiker zowel een weblink (uit Outlook en uit een Word-document) als een PDF-bestand (lokaal en als e-mailbijlage) openen om te verifiëren dat alles in het gewenste programma start. Leg de aangepaste instellingen kort vast in het ticket.

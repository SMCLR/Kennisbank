---
id: sd-mob-outlook-app-sync-stopt-batterij
title: Outlook of Teams op Android/iOS ontvangt geen meldingen door batterijoptimalisatie
category: servicedesk
subcategory: Mobiel en macOS
description: Los ontbrekende pushmeldingen en gestopte e-mailsynchronisatie in Outlook Mobile en Microsoft Teams op door batterij- en achtergrondinstellingen op Android en iOS te corrigeren.
kind: troubleshooting
platform: iOS / Android
difficulty: beginner
tech: [Outlook Mobile, Microsoft Teams, Android, iOS]
tags: [batterijoptimalisatie, pushmeldingen, Outlook Mobile, Teams Mobile, achtergrondverversing, energiebesparing, Focusmodus, synchronisatie, Android, iOS]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-mfa-authenticator-push-komt-niet-aan, sd-mob-android-werkprofiel-gepauzeerd, sd-mob-intune-compliance-geblokkeerd-update]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers melden regelmatig dat zakelijke e-mails in Outlook of chatberichten in Microsoft Teams pas binnenkomen wanneer ze de app handmatig openen. In de meeste gevallen is de oorzaak geen serverstoring, maar agressieve batterijoptimalisatie, energiebesparingsmodus of een geactiveerde Focusmodus op de smartphone. Met dit artikel herstel je de achtergrondverversing en pushmeldingen op Android en iOS zonder de app direct opnieuw te hoeven installeren.

> [!VERIFIEER]
> Menunamen voor batterijbeheer verschillen per Android-fabrikant (zoals Samsung One UI, Google Pixel of OnePlus) en per iOS-versie. Vraag de gebruiker altijd welk toestelmerk en welke OS-versie hij gebruikt.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Meldingen komen pas binnen na openen van Outlook of Teams | Batterijoptimalisatie (Doze / Sluimerstand) zet de app op de achtergrond stil | Zet batterijgebruik voor de app op `Onbeperkt` (Android) of schakel `Ververs op achtergrond` in (iOS) |
| Helemaal geen meldingen zichtbaar, wel nieuwe berichten in de app | Meldingen geblokkeerd in OS-instellingen of `Stille uren` actief in de app | Controleer systeemmeldingen en schakel `Niet storen` of `Stille uren` in Teams/Outlook uit |
| Alleen op mobiel netwerk geen synchronisatie, op Wi-Fi wel | Achtergrondgegevens beperkt of `Databesparing` ingeschakeld | Sta achtergrondgegevens en onbeperkt datagebruik voor de app toe |
| Geen meldingen terwijl Teams op de laptop openstaat | Teams onderdrukt mobiele pushmeldingen standaard bij activiteit op desktop | Controleer in Teams Mobile `Meldingen` > `Wanneer actief op bureaublad` |
| Alle zakelijke apps op Android zijn grijs en zwijgen | Het Android-werkprofiel staat gepauzeerd | Schakel het werkprofiel weer in en test de synchronisatie opnieuw |

## Stappenplan

1. **Verifieer de reikwijdte:** vraag of alleen Outlook/Teams geen meldingen geeft of alle apps op het toestel, en of het probleem zowel op Wi-Fi als op 4G/5G optreedt.
2. **Controleer algemene blokkades:** laat de gebruiker controleren of `Energiebesparingsmodus` (Android) / `Energiebesparingsmodus` (iOS) en `Niet storen` of `Focusmodus` uitstaan.
3. **Android (algemeen / Samsung):**
   - Open `Instellingen` > `Apps` > `Outlook` (en herhaal voor `Teams`).
   - Ga naar `Batterij` en kies `Onbeperkt` (in plaats van `Geoptimaliseerd` of `Beperkt`).
   - Controleer onder `Mobiele gegevens` of `Achtergrondgegevens toestaan` aan staat.
   - Controleer op Samsung-toestellen ook `Instellingen` > `Apparaatonderhoud` > `Batterij` > `Limieten achtergrondgebruik` en voeg Outlook en Teams toe aan `Nooit in sluimerstand`.
4. **iOS (iPhone / iPad):**
   - Open `Instellingen` > `Algemeen` > `Ververs op achtergrond` en zorg dat zowel de hoofdschakelaar als `Outlook` en `Teams` aan staan (`Wi-Fi en mobiele data`).
   - Open `Instellingen` > `Meldingen` > `Outlook` (en `Teams`) en controleer of `Sta meldingen toe` en `Directe aflevering` (niet `Gepland overzicht`) zijn gekozen.
5. **Controleer app-instellingen:** open in Microsoft Teams het profielicoon > `Meldingen` en controleer `Stille uren` en `Meldingen blokkeren` > `Wanneer actief op bureaublad`. Open in Outlook `Instellingen` > `Meldingen` en controleer of meldingen voor `Alle e-mails` of `Prioriteit` naar wens staan.
6. **Test direct met een proefbericht:** laat de gebruiker het scherm van de telefoon vergrendelen, stuur een testbericht via Teams of e-mail en controleer binnen 30 seconden of de pushmelding verschijnt.

```text safe
=== SERVICEDESK CHECKLIST PUSHMELDINGEN MOBIEL ===
1. Toesteltype & OS-versie   : [Android merk/versie of iOS versie]
2. Werkprofiel actief (Andr.): [Ja / N.v.t.]
3. Energiebesparing / Focus  : [Uitgeschakeld]
4. Batterij-uitzondering     : [Android: Onbeperkt / iOS: Ververs op achtergrond AAN]
5. App-meldingen OS & in-app : [Directe aflevering / Stille uren gecontroleerd]
6. Test bij vergrendeld scherm: [Geslaagd binnen 30 seconden]
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0318
Aanmelder        : K. Vermeulen (Verkoop)
Toestel          : Samsung Galaxy S24 (Android 15, werkprofiel via Intune)
Klacht           : Outlook en Teams geven sinds deze week geen meldingen meer; berichten komen pas binnen na openen van de app.

Diagnose en actie:
- Samsung Apparaatonderhoud had Outlook en Teams automatisch verplaatst naar "Apps in diepe sluimerstand".
- Batterijgebruik voor Outlook en Teams (werkprofiel) ingesteld op "Onbeperkt".
- Beide apps toegevoegd aan "Nooit in sluimerstand".
- In Teams Mobile gecontroleerd dat "Stille uren" uitstond.
- Scherm vergrendeld en testmail + Teams-bericht verstuurd: beide pushmeldingen kwamen binnen 10 seconden binnen.
Status           : Opgelost (First Time Fix)
```

## Veelvoorkomende fouten

- Alleen naar de meldingsinstellingen van de app kijken en de fabrikantspecifieke sluimerstand (zoals Samsung `Diepe sluimerstand`) vergeten.
- Vergeten dat Teams op mobiel standaard geen meldingen stuurt zolang de gebruiker actief is op Teams Desktop.
- Op Android met een werkprofiel per ongeluk de instellingen van de privé-versie van Outlook of Teams aanpassen in plaats van de werk-app met het koffertje-icoon.
- Direct de app verwijderen en opnieuw installeren, waardoor de gebruiker onnodig opnieuw moet aanmelden en MFA moet doorlopen zonder dat de OS-batterijlimiet is opgelost.

## Controle achteraf

- Laat de gebruiker de telefoon volledig vergrendelen en controleer met een echt testbericht (e-mail en Teams-chat) of de melding met geluid of banner verschijnt.
- Vraag de gebruiker of het probleem ook op mobiel netwerk (Wi-Fi tijdelijk uit) is opgelost.
- Leg in het ticket vast welke batterij- of meldingsinstelling is aangepast, zodat bij een terugkerende melding direct duidelijk is of een OS-update de instelling heeft teruggezet.
---
id: sd-mob-intune-compliance-geblokkeerd-update
title: Zakelijke e-mail op telefoon geblokkeerd door Intune: OS-update of pincode-eis oplossen
category: servicedesk
subcategory: Mobiel en macOS
description: Herstel geblokkeerde toegang tot zakelijke e-mail, Teams en OneDrive op iOS of Android wanneer Intune het toestel als niet-compatibel markeert.
kind: troubleshooting
platform: iOS / Android
difficulty: gemiddeld
tech: [Microsoft Intune, Entra ID, Conditional Access]
tags: [Intune, compliance, niet-compatibel, Bedrijfsportaal, Conditional Access, OS-update, pincode, werkmail geblokkeerd, MDM]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-telefoon-intune-bedrijfsportaal-inschrijving, servicedesk-iphone-android-werkprofiel-intune-verwijderen, sd-mob-android-werkprofiel-gepauzeerd]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een smartphone niet meer voldoet aan het beveiligingsbeleid van de organisatie (bijvoorbeeld een verouderde iOS- of Android-versie, te zwakke toegangscode of ontbrekende schijfversleuteling), markeert Microsoft Intune het apparaat als `Niet compatibel` (*Not compliant*). Voorwaardelijke toegang (*Conditional Access*) blokkeert dan direct Outlook, Teams en SharePoint op het toestel. Met deze werkwijze achterhaal je de exacte beleidseis en herstel je de toegang gestructureerd.

> [!VERIFIEER]
> De exacte minimumversie van iOS/Android, minimale pincodelengte en eventuele respijtperiode (*grace period*) worden door je eigen organisatie in Microsoft Intune ingesteld. Controleer de actuele compliance-regels in het Intune-beheercentrum.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Melding `Uw apparaat voldoet niet aan het beleid` bij openen Outlook/Teams | OS-versie of beveiligingspatch loopt achter op het Intune-minimum | Laat de gebruiker de nieuwste iOS/Android-update installeren en herstarten |
| Bedrijfsportaal meldt `Wachtwoord voldoet niet aan vereisten` | Pincode is te kort, te simpel of schermvergrendeling staat uit | Stel een toegangscode in die voldoet aan de lengte- en complexiteitseis |
| Toestel blijft `Niet compatibel` na installeren van update | Intune heeft de nieuwe status nog niet gesynchroniseerd | Start handmatige statuscontrole in de app `Bedrijfsportaal` (`Apparaatinstellingen controleren`) |
| Melding over `Jailbreak` of `Root` gedetecteerd | Aangepast OS, ontgrendelde bootloader of niet-ondersteund toestel | Toegang niet forceren; escaleer naar 2e lijn / Security voor vervangend toestel |
| Apparaat staat dubbel of verouderd in Bedrijfsportaal | Eerdere herinstallatie of toestelwissel zonder netjes afmelden | Verwijder het oude apparaatrecord in Intune of schrijf het toestel opnieuw in |

## Stappenplan

1. **Vraag de exacte melding op:** laat de gebruiker de app `Intune-bedrijfsportaal` (*Company Portal*) openen, naar `Apparaten` gaan en op zijn eigen toestel tikken. Daar staat met een rood uitroepteken precies aan welke eis het toestel niet voldoet.
2. **Controleer de status in Intune (indien leesrechten):** open het Microsoft Intune-beheercentrum (`intune.microsoft.com`) > `Apparaten` > zoek op gebruiker of apparaatnaam > tabblad `Apparaatcompatibiliteit` (*Device compliance*) en bekijk de gefaalde beleidsregel.
3. **Los de onderliggende oorzaak op het toestel op:**
   - **OS-update vereist:** laat de gebruiker op Wi-Fi en aan de oplader een back-up controleren en via `Instellingen` > `Algemeen` > `Software-update` (iOS) of `Instellingen` > `Systeem` / `Software-update` (Android) bijwerken.
   - **Pincode-eis:** laat de gebruiker via `Instellingen` > `Face ID/Touch ID en toegangscode` (iOS) of `Beveiliging en privacy` > `Schermvergrendeling` (Android) een geldige pincode instellen (vaak minimaal 6 cijfers).
   - **Beveiligingsapp / dreigingsniveau:** controleer of Microsoft Defender for Endpoint actief en aangemeld is als het beleid dit vereist.
4. **Forceer een compliance-synchronisatie:** open opnieuw `Bedrijfsportaal` > `Apparaten` > kies het toestel > tik op `Apparaatinstellingen controleren` (*Check device settings*). Wacht 2 tot 5 minuten tot de status op groen (`Kan toegang krijgen tot bedrijfsbronnen`) springt.
5. **Ververs de aanmeldsessie:** sluit Outlook en Teams volledig af (wegvegen uit de app-switcher) en open Outlook opnieuw. Bij aanhoudende blokkade kan het tot 15 minuten duren voordat Entra ID de nieuwe compliance-status overneemt.

```text safe
=== CONTROLELIJST INTUNE COMPLIANCE-HERSTEL ===
1. Gebruiker & UPN            : [voornaam.achternaam@bedrijf.nl]
2. Apparaatnaam in Intune     : [bijv. iPhone van J. de Vries]
3. Gefaalde regel             : [OS-versie / Pincode / Versleuteling / Defender]
4. Uitgevoerde herstelactie   : [Update naar iOS 18.x / 6-cijferige pincode ingesteld]
5. Sync in Bedrijfsportaal    : [Status groen om HH:MM]
6. Test Outlook & Teams       : [Nieuwe mail en chat succesvol geladen]
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0341
Aanmelder        : L. Peeters (HR)
Toestel          : iPhone 13 (iOS 17.4.1 -> iOS 18.2)
Klacht           : Outlook op iPhone geeft melding "U hebt geen toegang tot deze bron omdat uw apparaat niet compatibel is".

Diagnose in Intune:
- Apparaatcompatibiliteit: Niet compatibel
- Gefaalde instelling    : Minimale OS-versie (vereist: 18.0, huidig: 17.4.1)

Actie:
- Gebruiker laten aansluiten op Wi-Fi en stroom, iOS-update naar 18.2 uitgevoerd (duur: 25 min).
- In Bedrijfsportaal gekozen voor "Apparaatinstellingen controleren".
- Na 4 minuten sprong de status op "Compatibel".
- Outlook opnieuw gestart: mailbox synchroniseert direct weer.
Status           : Opgelost
```

## Veelvoorkomende fouten

- Gebruiker vragen een nieuwe pincode in te stellen zonder eerst in `Bedrijfsportaal` de werkelijke gefaalde regel te controleren.
- Direct een OS-update starten terwijl de accu onder 20% zit of er onvoldoende vrije opslagruimte is, waardoor de update halverwege afbreekt.
- Te snel concluderen dat de oplossing niet werkt: tussen het groen worden in Intune en het opheffen van de blokkade in Conditional Access kan 5 tot 15 minuten vertraging zitten.
- Een verouderd privétoestel (BYOD) dat geen officiële fabrikantupdates meer krijgt eindeloos proberen te patchen in plaats van te escaleren voor een zakelijk toestel.

## Escalatie en afronding

- Controleer samen met de gebruiker dat zowel `Bedrijfsportaal` op groen staat als dat Outlook en Teams nieuwe berichten ophalen.
- Escaleer naar de 2e lijn (Werkplekbeheer / Intune-beheer) als het toestel na een geldige update en 30 minuten wachten nog steeds `Niet compatibel` blijft, of als het toestel hardwarematig geen ondersteunde OS-versie meer kan draaien.
- Vermeld bij escalatie altijd: UPN, apparaatnaam/serienummer uit Intune, huidige OS-versie, exacte gefaalde beleidsregel en het tijdstip van de laatste synchronisatie.
---
id: sd-mob-authenticator-backup-overzetten-telefoon
title: Microsoft Authenticator veilig overzetten naar een nieuwe smartphone zonder MFA-lockout
category: servicedesk
subcategory: Mobiel en macOS
description: Begeleid medewerkers stap voor stap bij het overzetten van Microsoft Authenticator naar een nieuwe telefoon zodat ze niet buitengesloten raken van Microsoft 365.
kind: procedure
platform: iOS / Android
difficulty: gemiddeld
tech: [Microsoft Authenticator, Entra ID, MFA]
tags: [Microsoft Authenticator, MFA, nieuwe telefoon, cloudback-up, QR-code, My Sign-Ins, aanmeldingsmethode, TAP, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-mfa-nieuw-toestel-telefoon-kwijt-herstel, servicedesk-mfa-authenticator-push-komt-niet-aan, servicedesk-telefoon-dual-sim-esim-zakelijk-activeren]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een toestelwissel denken gebruikers vaak dat een iCloud- of Google-back-up hun zakelijke Microsoft Authenticator-koppeling automatisch overzet. Voor zakelijke Entra ID-accounts worden pushmeldingen en eenmalige codes echter om beveiligingsredenen niet volledig actief overgezet: het nieuwe toestel moet opnieuw worden geregistreerd. Met deze procedure voorkom je een MFA-lockout en houd je het account veilig.

> [!VERIFIEER]
> Controleer voordat je MFA-methoden reset of een Tijdelijke Toegangspas (*Temporary Access Pass*, TAP) uitgeeft altijd de identiteit van de medewerker volgens de interne verificatieprocedure (bijvoorbeeld videocall met legitimatie of terugbellen via leidinggevende).

## Diagnose en oorzaken

| Situatie | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Oude telefoon is nog aanwezig en werkt | Meest veilige scenario voor selfservice-overdracht | Laat de gebruiker via `mysignins.microsoft.com` het nieuwe toestel toevoegen en met het oude toestel goedkeuren |
| Gebruiker heeft iCloud/Google-herstel gedaan, maar account staat op `Actie vereist` | Zakelijke Entra ID-sleutels worden niet meegekopieerd in een back-up | Voeg het werkaccount opnieuw toe via QR-code op `mysignins.microsoft.com` |
| Oude telefoon is al gewist of defect | Geen werkende tweede factor meer beschikbaar | Verifieer identiteit en geef een eenmalige TAP of zet `MFA opnieuw registreren` aan in Entra ID |
| Gebruiker ziet foutmelding bij scannen QR-code | QR-code verlopen of camera-rechten voor Authenticator staan uit | Vernieuw de QR-code in de browser en sta cameratoegang toe voor Microsoft Authenticator |

## Stappenplan

### Scenario A: Oude telefoon werkt nog (aanbevolen)

1. **Installeer de app op de nieuwe telefoon:** laat de gebruiker `Microsoft Authenticator` installeren vanuit de Apple App Store of Google Play Store (let op de officiële uitgever: Microsoft Corporation).
2. **Open de beveiligingspagina op een laptop of pc:** laat de gebruiker in een browser gaan naar `https://mysignins.microsoft.com/security-info` en inloggen met zijn zakelijke account. Keur deze aanmelding nog goed op de **oude** telefoon.
3. **Voeg het nieuwe toestel toe:** klik op `+ Aanmeldingsmethode toevoegen` > kies `Microsoft Authenticator` > klik op `Volgende` tot de QR-code verschijnt.
4. **Scan de QR-code op de nieuwe telefoon:** open `Microsoft Authenticator` op het nieuwe toestel > tik op `+` > `Werk- of schoolaccount` > `Een QR-code scannen` en scan de code op het laptopscherm.
5. **Test de nieuwe koppeling:** rond de testmelding met nummermatching af op de nieuwe telefoon en controleer dat het nieuwe toestel in de lijst op `mysignins.microsoft.com` staat.
6. **Verwijder het oude toestel:** stel zo nodig het nieuwe toestel in als standaardmethode en verwijder pas na een succesvolle proefaanmelding de oude Authenticator-vermelding uit `Beveiligingsgegevens`.

### Scenario B: Oude telefoon is al weg of gewist

1. **Identiteit verifiëren:** voer de verplichte identiteitscontrole uit volgens het servicedeskbeleid (nooit alleen op basis van een e-mail of onbekend 06-nummer).
2. **Tijdelijke toegang of herregistratie:** vraag in het Entra-beheercentrum (`entra.microsoft.com`) > `Gebruikers` > gebruiker > `Verificatiemethoden` óf een **Tijdelijke Toegangspas (TAP)** aan (voorkeur) óf klik op `Opnieuw registreren voor meervoudige verificatie vereisen`.
3. **Nieuwe registratie uitvoeren:** begeleid de gebruiker terwijl hij inlogt en direct de nieuwe Authenticator-app koppelt. Verwijder daarna de oude, niet meer gebruikte telefoon uit de verificatiemethoden.

```text safe
=== SERVICEDESK SCRIPT: MFA OVERZETTEN BIJ NIEUW TOESTEL ===
1. Oude telefoon nog beschikbaar? : [Ja -> Scenario A / Nee -> Scenario B]
2. Identiteit geverifieerd (B)    : [Methode + tijdstip, bijv. Teams-video met ID]
3. Portaal gebruikt               : https://mysignins.microsoft.com/security-info
4. Nieuwe Authenticator gekoppeld : [Ja, nummermatching getest]
5. Oude toestel verwijderd        : [Ja, oude vermelding verwijderd uit Entra/My Sign-Ins]
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0355
Aanmelder        : R. Bos (Projectmanagement)
Vraag            : Nieuwe iPhone 16 ontvangen; Microsoft Authenticator vraagt om "Actie vereist" na overzetten via iCloud.

Actie:
- Gecontroleerd dat oude iPhone 13 nog actief was en niet gewist.
- Samen met gebruiker https://mysignins.microsoft.com/security-info geopend op laptop en goedgekeurd via oude iPhone.
- Nieuwe aanmeldingsmethode "Microsoft Authenticator" toegevoegd en QR-code gescand met iPhone 16.
- Testmelding (nummermatching) op iPhone 16 geslaagd.
- Oude iPhone 13 verwijderd uit Beveiligingsgegevens en daarna pas geadviseerd om het oude toestel terug te zetten naar fabrieksinstellingen.
Status           : Opgelost
```

## Veelvoorkomende fouten

- De oude telefoon al wissen of inleveren voordat de nieuwe Microsoft Authenticator daadwerkelijk is getest met een echte aanmelding.
- De oude Authenticator-vermelding laten staan in `Beveiligingsgegevens`, waardoor pushmeldingen of verzoeken later naar een niet-bestaand toestel worden gestuurd.
- Een MFA-reset uitvoeren zonder degelijke identiteitsverificatie, wat een ernstig social-engineeringrisico vormt.
- Per ongeluk een `Persoonlijk account` in plaats van `Werk- of schoolaccount` kiezen bij het scannen van de zakelijke QR-code.

## Controle achteraf

- Laat de gebruiker in een privévenster van de browser inloggen op `https://portal.office.com` om te bevestigen dat de nummermatching direct op het nieuwe toestel binnenkomt.
- Controleer of de oude telefoon uit `Beveiligingsgegevens` is verwijderd (of bij verlies/diefstal volledig is geblokkeerd).
- Herinner de gebruiker eraan om eventuele persoonlijke 2FA-codes (zoals DigiD of privé-accounts) apart over te zetten voordat het oude toestel wordt gewist.
---
id: sd-mob-telefoon-verloren-gestolen-wipe
title: Procedure bij verloren of gestolen zakelijke smartphone: direct blokkeren en remote wipe
category: servicedesk
subcategory: Mobiel en macOS
description: Beperk datalekrisico direct wanneer een medewerker een zakelijke smartphone verliest of melding maakt van diefstal door sessies in te trekken, de simkaart te blokkeren en een remote wipe uit te voeren.
kind: procedure
platform: iOS / Android
difficulty: gemiddeld
tech: [Microsoft Intune, Entra ID, MDM]
tags: [verloren telefoon, gestolen smartphone, remote wipe, wissen, buiten gebruik stellen, sessies intrekken, simkaart blokkeren, beveiligingsincident, Intune]
wp: [B1-K1-W2, B1-K3-W2]
related: [verloren-bedrijfslaptop-eerste-melding, servicedesk-mfa-nieuw-toestel-telefoon-kwijt-herstel, servicedesk-telefoon-intune-bedrijfsportaal-inschrijving]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een verloren of gestolen smartphone met toegang tot zakelijke e-mail, Teams, OneDrive en MFA-tokens is een urgent beveiligingsincident (P1/P2). Snel en gestructureerd handelen voorkomt ongeautoriseerde toegang tot bedrijfsgegevens en mogelijke misbruik van de simkaart of Authenticator-app. Deze procedure beschrijft de vaste volgorde voor de 1e lijn servicedesk en de overdracht naar Security/2e lijn.

> [!VERIFIEER]
> Gebruik op een zakelijk eigendomstoestel (*Corporate-owned*) de actie `Wissen` (*Wipe*) in Intune, maar gebruik op een privétoestel (BYOD) uitsluitend `Buiten gebruik stellen` (*Retire*) zodat alleen bedrijfsgegevens worden verwijderd en geen privégegevens van de medewerker verloren gaan.

## Diagnose en oorzaken

| Situatie | Risico | Directe actie |
| --- | --- | --- |
| Zakelijke telefoon (Corporate) verloren of gestolen | Volledige toegang tot zakelijke apps, cache, simkaart en MFA | Sessies intrekken, MFA-app verwijderen, simkaart blokkeren en `Wissen` (*Wipe*) starten in Intune |
| Privételefoon (BYOD) met zakelijk profiel kwijt | Risico op toegang tot bedrijfsdata via werkprofiel of MAM-apps | Sessies intrekken, MFA-app verwijderen en `Buiten gebruik stellen` (*Retire*) of app-selectieve wipe starten |
| Telefoon staat uit of heeft geen internetverbinding | Wipe-opdracht blijft in wachtrij staan tot het toestel online komt | Wipe toch direct klaarzetten (wordt uitgevoerd zodra verbinding ontstaat) én sessies/wachtwoord direct intrekken |
| Vermoeden van diefstal met geopende/ontgrendelde telefoon | Acuut risico op datalek en accountovername | Direct account tijdelijk blokkeren of wachtwoord resetten + escaleren naar Information Security / FG (AVG) |

## Stappenplan

1. **Registreer als urgent beveiligingsincident:** maak direct een melding aan met hoge prioriteit en verzamel kerngegevens: tijdstip en locatie van verlies/diefstal, of het toestel vergrendeld was (pincode/biometrie), of het een zakelijk toestel of BYOD betreft en of er al aangifte is gedaan.
2. **Trek actieve sessies in (Entra ID):** open `entra.microsoft.com` > `Gebruikers` > zoek de medewerker > klik op `Sessies intrekken` (*Revoke sessions*). Verwijder onder `Verificatiemethoden` direct de Microsoft Authenticator-koppeling van het vermiste toestel.
3. **Blokkeer of reset het wachtwoord bij verhoogd risico:** als de gebruiker twijfelt of de pincode sterk genoeg was of als het toestel ontgrendeld is gestolen, reset dan direct het wachtwoord (of schakel tijdelijk aanmelden uit tot het gesprek is afgerond).
4. **Start remote wipe of retire in Microsoft Intune:**
   - Open `intune.microsoft.com` > `Apparaten` > zoek het toestel op naam, serienummer of IMEI.
   - Controleer het veld `Eigendom` (*Ownership*): `Bedrijf` (*Corporate*) of `Persoonlijk` (*Personal*).
   - Kies bij `Bedrijf`: **`Wissen` (*Wipe*)** (fabrieksinstellingen herstellen). Kies bij `Persoonlijk` (BYOD): **`Buiten gebruik stellen` (*Retire*)** (alleen bedrijfsdata verwijderen).
   - Noteer het exacte tijdstip waarop de opdracht is verstuurd en controleer of de status verandert naar `Wissen in behandeling` (*Wipe pending*) of `Gewist`.
5. **Blokkeer de zakelijke simkaart / eSIM:** meld het telefoonnummer en simkaartnummer (ICCID) direct bij het telecombeheerportaal of de provider om bel-, sms- en datamisbruik (inclusief sms-MFA-onderschepping) te voorkomen.
6. **Informeer Security / Privacy Officer:** meld het incident volgens het interne datalekprotocol bij Information Security of de Functionaris Gegevensbescherming (FG), zeker wanneer het toestel gestolen is of niet versleuteld/vergrendeld was.

```text safe
=== INCIDENTLOG VERLOREN / GESTOLEN SMARTPHONE ===
Melder & UPN              : [Naam / voornaam.achternaam@bedrijf.nl]
Tijdstip verlies/diefstal : [dd-mm-jjjj HH:MM]
Locatie & omstandigheden  : [Bijv. gestolen uit tas in trein / verloren op locatie]
Type toestel & eigendom   : [Merk/model | Corporate of BYOD | IMEI/Serienummer]
Schermvergrendeling actief: [Ja, 6-cijferige code + Face ID / Onbekend]
Actie 1 - Entra sessies   : [Ingetrokken om HH:MM + oude Authenticator verwijderd]
Actie 2 - Intune opdracht : [Wipe (Corporate) / Retire (BYOD) gestart om HH:MM]
Actie 3 - Simkaart/eSIM   : [Geblokkeerd via telecomportaal om HH:MM]
Actie 4 - Security / AVG  : [Gemeld bij Security Officer, referentie ...]
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0379 (P2 - Beveiligingsincident)
Aanmelder        : D. Kuipers (Buitendienst)
Incident         : Zakelijke iPhone 15 gestolen uit jaszak tijdens klantbezoek om 13:45. Toestel heeft 6-cijferige pincode en Face ID.

Uitgevoerde acties:
- 14:02: In Entra ID alle actieve sessies ingetrokken en Authenticator op iPhone 15 verwijderd.
- 14:04: In Intune gecontroleerd (Eigendom: Bedrijf, versleuteling: Actief) en "Wissen" (Wipe) gestart. Status: Wipe pending.
- 14:07: Zakelijke simkaart geblokkeerd via telecomportaal en nieuwe eSIM aangevraagd voor vervangend toestel.
- 14:12: Melding doorgestuurd naar Information Security conform datalekprocedure.
- 14:15: Gebruiker geadviseerd polit aangifte te doen met vermelding van IMEI-nummer uit CMDB.
Status           : Beveiligd / Wacht op vervangend toestel
```

## Veelvoorkomende fouten

- Per ongeluk `Wissen` (*Wipe*) uitvoeren op een privétoestel (BYOD) in plaats van `Buiten gebruik stellen` (*Retire*), waardoor privéfoto's en privégegevens worden gewist.
- Wel een remote wipe starten maar vergeten de simkaart te blokkeren of de oude Authenticator-koppeling uit Entra ID te verwijderen.
- Het apparaatrecord direct uit Intune verwijderen (`Delete`) voordat de wipe-opdracht is aangekomen op het toestel, waardoor het toestel de wisopdracht nooit meer ontvangt.
- Vergeten om het incident door te geven aan Information Security / Privacy voor de wettelijke 72-uursbeoordeling bij mogelijk datalek.

## Escalatie en afronding

- Laat het apparaatrecord in Intune staan zolang de status op `Wissen in behandeling` staat en controleer later of de bevestiging is binnengekomen.
- Geef de medewerker het IMEI-nummer uit de CMDB of Intune mee voor de politieaangifte en start de standaardaanvraag voor een vervangend toestel en nieuwe MFA-registratie.
- Sluit de beveiligingsmelding pas af nadat Security akkoord heeft gegeven op de afhandeling en de CMDB-status van het toestel op `Vermist/Gestolen` staat.
---
id: sd-mob-ios-ipad-wifi-prive-adres-mac
title: Privé Wi-Fi-adres (MAC-randomisatie) op iPhone/Android geeft problemen met NAC of Wi-Fi-registratie
category: servicedesk
subcategory: Mobiel en macOS
description: Los verbindingsproblemen met zakelijke Wi-Fi, captive portals of MAC-gebaseerde netwerktoegang (NAC) op die worden veroorzaakt door MAC-randomisatie op iOS en Android.
kind: troubleshooting
platform: iOS / Android
difficulty: gemiddeld
tech: [iOS, Android, Wi-Fi, NAC]
tags: [Privé Wi-Fi-adres, MAC-randomisatie, MAC-adres, NAC, 802.1X, bedrijfs-wifi, iPhone, iPad, Android, netwerktoegang]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-apple-ios-mail-profiel-certificaat-diagnose, servicedesk-macbook-macos-bedrijfsnetwerk-wifi-certificaat, sd-mob-intune-compliance-geblokkeerd-update]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne iPhones, iPads en Android-toestellen gebruiken standaard een willekeurig gegenereerd MAC-adres per Wi-Fi-netwerk (`Privé Wi-Fi-adres` op iOS/iPadOS of `Willekeurig MAC-adres` op Android). Op openbare netwerken verhoogt dit de privacy, maar op zakelijke netwerken met Network Access Control (NAC), DHCP-reserveringen of apparaatregistratie op MAC-adres leidt dit tot geweigerde toegang, herhaaldelijke captive-portal-aanmeldingen of onbekende apparaten in de netwerkconsole.

> [!VERIFIEER]
> Schakel MAC-randomisatie uitsluitend uit voor het specifieke **bedrijfs-SSID** (per netwerk) en nooit globaal voor openbare Wi-Fi-netwerken. Controleer of jouw organisatie dit centraal via een Intune/MDM Wi-Fi-profiel afdwingt.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Telefoon verbindt met bedrijfs-Wi-Fi maar krijgt geen internet of wordt in quarantaine-VLAN geplaatst | NAC herkent het gerandomiseerde MAC-adres niet als geregistreerd bedrijfstoestel | Schakel `Privé Wi-Fi-adres` uit voor het bedrijfs-SSID en verbind opnieuw |
| Gebruiker moet elke dag opnieuw inloggen op het gast- of BYOD-portaal | iOS (`Roterend` privéadres) of Android genereert periodiek een nieuw MAC-adres | Zet op iOS het adres voor dat netwerk op `Uit` (zakelijk) of `Vast` (BYOD-portaal) |
| Netwerkbeheer ziet het geregistreerde MAC-adres uit Intune niet terug op de Wi-Fi-controller | Toestel meldt zich aan met een virtueel MAC-adres in plaats van het hardware-MAC | Laat gebruiker MAC-randomisatie uitschakelen en vergelijk het Wi-Fi-adres opnieuw |
| Instelling `Privé Wi-Fi-adres` is grijs en niet aanpasbaar | Het Wi-Fi-profiel wordt beheerd via MDM (Intune/Jamf) | Escaleer naar 2e lijn om de optie `Disable MAC randomization` in het MDM-profiel te controleren |

## Stappenplan

1. **Bevestig het juiste netwerk:** controleer dat de gebruiker probeert te verbinden met het juiste zakelijke SSID (en niet met het gastennetwerk) en noteer het hardware-MAC-adres indien nodig uit Intune of `Instellingen` > `Algemeen` > `Info` (iOS) / `Over de telefoon` (Android).
2. **Aanpassen op iPhone / iPad (iOS 18 en eerder):**
   - Open `Instellingen` > `Wi-Fi`.
   - Tik op de blauwe **`i`** naast de naam van het zakelijke Wi-Fi-netwerk.
   - Tik op `Privé Wi-Fi-adres` en kies `Uit` (op oudere iOS-versies: schuif de schakelaar naar uit).
   - Bevestig de waarschuwing; het toestel verbreekt kort de verbinding en verbindt opnieuw met het echte hardware-MAC-adres.
3. **Aanpassen op Android (Pixel / Samsung):**
   - Open `Instellingen` > `Netwerk en internet` (of `Verbindingen`) > `Wi-Fi`.
   - Tik op het tandwiel naast het zakelijke Wi-Fi-netwerk > `Privacy` (of `Meer weergeven` > `Type MAC-adres`).
   - Kies `MAC-adres van telefoon gebruiken` (in plaats van `Willekeurig MAC-adres`).
   - Verbreek de Wi-Fi-verbinding kort en verbind opnieuw.
4. **Verifieer IP-adres en netwerktoegang:** controleer of het toestel nu een geldig IP-adres in het juiste zakelijke subnet krijgt en of interne webapps, Outlook en Teams direct werken.
5. **Controleer bij blijvende blokkade:** als het toestel ook met het hardware-MAC-adres geen toegang krijgt, controleer dan of het MAC-adres al in NAC is geregistreerd of dat een 802.1X-certificaat ontbreekt.

```text safe
=== CONTROLELIJST MAC-RANDOMISATIE & NAC ===
1. Bedrijfs-SSID             : [Bijv. Corp-WiFi]
2. Toestel & OS-versie       : [iPhone 15 / iOS 18.2 of Samsung S24 / Android 15]
3. Privé Wi-Fi-adres status  : [Stond op Roterend -> gewijzigd naar Uit voor Corp-WiFi]
4. Hardware Wi-Fi MAC-adres  : [AA:BB:CC:11:22:33 (alleen ter controle met NAC)]
5. Nieuw IP-adres / toegang  : [Geldig bedrijfs-IP ontvangen, intranet & mail bereikbaar]
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0392
Aanmelder        : M. Hendriks (Facilitair)
Toestel          : iPad Air (iPadOS 18.1)
Klacht           : iPad verbindt wel met Corp-WiFi maar opent geen intranet en valt steeds terug in het quarantaine-netwerk.

Diagnose en actie:
- Netwerkbeheer meldde dat het MAC-adres van de iPad afweek van het geregistreerde adres in de NAC-lijst.
- Op de iPad onder Instellingen > Wi-Fi > (i) bij Corp-WiFi stond "Privé Wi-Fi-adres" op "Roterend".
- Instelling voor Corp-WiFi gewijzigd naar "Uit" en opnieuw verbonden.
- iPad kreeg direct het juiste bedrijfs-IP-adres; intranet en Outlook werken weer zonder onderbreking.
Status           : Opgelost
```

## Veelvoorkomende fouten

- Gebruikers adviseren om `Privé Wi-Fi-adres` op alle netwerken uit te schakelen, terwijl dit per SSID instelbaar is en op openbare hotspots juist aan moet blijven.
- Het gerandomiseerde MAC-adres doorgeven aan netwerkbeheer om te whitelisten; zodra het toestel het adres opnieuw roteert of het netwerk vergeet, valt de verbinding weer weg.
- Vergeten dat iOS bij het kiezen van `Vergeet dit netwerk` de instelling voor `Privé Wi-Fi-adres` weer terugzet op de standaardwaarde (`Vast` of `Roterend`).
- Niet controleren of het probleem eigenlijk een verlopen 802.1X Wi-Fi-certificaat is in plaats van MAC-filtering.

## Controle achteraf

- Laat de gebruiker Wi-Fi eenmaal uit- en weer aanzetten om te testen of de verbinding stabiel blijft in het juiste bedrijfsnetwerk.
- Controleer dat de iOS-melding `Privacywaarschuwing` niet tot verwarring leidt: leg de gebruiker kort uit dat deze melding normaal is wanneer `Privé Wi-Fi-adres` bewust is uitgeschakeld voor het vertrouwde bedrijfsnetwerk.
- Escaleer naar Netwerkbeheer / Intune-beheer als meerdere gebruikers hetzelfde probleem melden, zodat MAC-randomisatie via een centraal MDM Wi-Fi-profiel kan worden uitgeschakeld.
---
id: sd-mob-android-werkprofiel-gepauzeerd
title: Zakelijke apps grijs op Android: Werkprofiel weer inschakelen en synchronisatie controleren
category: servicedesk
subcategory: Mobiel en macOS
description: Herstel grijs weergegeven zakelijke apps zoals Outlook en Teams op Android door het gepauzeerde Android-werkprofiel weer in te schakelen en de Intune-synchronisatie te controleren.
kind: troubleshooting
platform: Android
difficulty: beginner
tech: [Android Enterprise, Microsoft Intune, Werkprofiel]
tags: [Android werkprofiel, werkapps grijs, gepauzeerd, koffertje-icoon, Intune, Bedrijfsportaal, synchronisatie, Outlook, Teams]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-telefoon-intune-bedrijfsportaal-inschrijving, servicedesk-iphone-android-werkprofiel-intune-verwijderen, sd-mob-outlook-app-sync-stopt-batterij]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op Android-telefoons met Android Enterprise worden zakelijke apps gescheiden van privé-apps in een apart **Werkprofiel** (herkenbaar aan het kleine koffertje-icoon op de app-iconen). Gebruikers kunnen dit werkprofiel per ongeluk pauzeren via de snelle instellingen of via een ingesteld tijdschema. Zodra het werkprofiel gepauzeerd is, worden alle zakelijke apps grijs, komen er geen meldingen meer binnen en kunnen de apps niet meer worden geopend.

> [!VERIFIEER]
> De exacte plek van de schakelaar `Werk-apps` of `Werkprofiel` verschilt tussen Android-fabrikanten (bijvoorbeeld het tabblad `Werk` in de app-lade bij Google Pixel/Samsung of via `Instellingen` > `Accounts en back-up` / `Wachtwoorden en accounts`).

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Alle apps met een koffertje-icoon zijn grijs en tonen `Werk-apps zijn gepauzeerd` | Werkprofiel handmatig uitgezet via snelle instellingen of app-lade | Schakel `Werk-apps` direct weer in via het tabblad `Werk` of de snelle instellingen |
| Werkprofiel schakelt elke avond of in het weekend automatisch uit | Tijdschema of `Digitaal welzijn` / `Bedtijdmodus` pauzeert werk-apps | Controleer `Instellingen` > `Digitaal welzijn` of het werkprofielschema en pas aan naar wens |
| Werkprofiel staat aan, maar apps blijven geblokkeerd of vragen om aanmelden | Intune-token verlopen of toestel niet meer compatibel na lange pauze | Open `Bedrijfsportaal` (met koffertje), meld opnieuw aan en kies `Apparaatinstellingen controleren` |
| Gebruiker vindt het tabblad `Werk` of de zakelijke apps helemaal niet meer | Werkprofiel is verwijderd (door gebruiker of via Intune `Retire`) | Controleer apparaatstatus in Intune; schrijf het toestel opnieuw in via Bedrijfsportaal |

## Stappenplan

1. **Herken het symptoom:** vraag de gebruiker of de iconen van zakelijke apps (Outlook, Teams, Edge met een klein koffertje) grijs zijn weergegeven of dat er een koffertje met een streep erdoor in de statusbalk bovenaan staat.
2. **Schakel het werkprofiel direct weer in (snelste route):**
   - Veeg vanaf de bovenkant van het scherm omlaag om de **Snelle instellingen** te openen en tik op de tegel `Werk-apps` (of `Werkprofiel`) zodat deze weer actief/gekleurd wordt.
   - **Alternatief via de app-lade:** open het overzicht met alle apps, tik onderaan of bovenaan op het tabblad `Werk` en zet de schakelaar `Werk-apps` (of `Werk-apps inschakelen`) aan.
3. **Via Android-instellingen (als de tegel ontbreekt):**
   - Ga naar `Instellingen` > `Wachtwoorden en accounts` (of `Accounts en back-up` > `Accounts beheren`) > tabblad `Werk` en schakel `Werkprofiel` in.
4. **Controleer op automatisch tijdschema:** als het probleem telkens op vaste tijdstippen terugkomt, laat de gebruiker in `Instellingen` > `Digitaal welzijn en ouderlijk toezicht` controleren of er een schema of focusmodus is ingesteld die werk-apps automatisch pauzeert.
5. **Forceer synchronisatie na heractivering:** open de app `Bedrijfsportaal` (werkprofiel) > `Apparaten` > selecteer het toestel > `Apparaatinstellingen controleren`. Open daarna Outlook en Teams en verifieer dat nieuwe berichten direct binnenkomen.

```text safe
=== SERVICEDESK CHECKLIST ANDROID WERKPROFIEL ===
1. Apps met koffertje grijs?   : [Ja / Nee]
2. Werkprofiel ingeschakeld    : [Via snelle instellingen / App-lade tabblad Werk]
3. Automatisch schema actief?  : [Gecontroleerd in Digitaal welzijn: Nee / Aangepast]
4. Bedrijfsportaal gesynct     : [Ja, status Compatibel]
5. Outlook & Teams getest      : [Nieuwe e-mails en chats laden weer]
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0406
Aanmelder        : T. Willems (Logistiek)
Toestel          : Samsung Galaxy A55 (Android 14)
Klacht           : Outlook en Teams zijn plotseling grijs en openen niet meer; melding "Werkprofiel is gepauzeerd".

Actie:
- Gebruiker laten vegen in de app-lade naar het tabblad "Werk".
- Onderaan stond de schakelaar "Werk-apps" uitgeschakeld (per ongeluk aangetikt via snelle instellingen).
- Schakelaar weer aangezet: iconen kregen direct weer kleur.
- In Outlook en Teams gecontroleerd dat achterstallige berichten direct binnenkwamen en een testbericht verstuurd.
Status           : Opgelost (First Time Fix)
```

## Veelvoorkomende fouten

- Denken dat de gebruiker is geblokkeerd door Intune of dat het account is gehackt, terwijl alleen de werkprofiel-schakelaar op het toestel uitstaat.
- De gebruiker adviseren om Outlook of Teams opnieuw te installeren vanuit de reguliere Play Store (privéprofiel) in plaats van het werkprofiel te heractiveren.
- Vergeten te vragen of het probleem elke dag op hetzelfde tijdstip gebeurt, waardoor een actief tijdschema in `Digitaal welzijn` onopgemerkt blijft.
- Geen controle doen in `Bedrijfsportaal` wanneer het werkprofiel meerdere weken gepauzeerd heeft gestaan (na lange pauze kan een compliance-sync nodig zijn).

## Controle achteraf

- Controleer samen met de gebruiker dat de app-iconen weer in kleur staan en dat het gepauzeerde koffertje-icoon uit de statusbalk verdwenen is.
- Laat de gebruiker Outlook en Teams openen en een korte synchronisatie uitvoeren.
- Leg de gebruiker kort uit waar de schakelaar zit (handig voor tijdens vakantie, maar ook makkelijk zelf weer aan te zetten).
---
id: sd-mac-keychain-wachtwoord-veranderd-popups
title: macOS Sleutelhanger (Keychain) blijft om oud wachtwoord vragen na wachtwoordwijziging
category: servicedesk
subcategory: Mobiel en macOS
description: Los herhaalde macOS Sleutelhanger-pop-ups op wanneer het inlogwachtwoord van een MacBook niet meer synchroon loopt met het wachtwoord van de login-sleutelhanger.
kind: troubleshooting
platform: macOS
difficulty: gemiddeld
tech: [macOS, Sleutelhangertoegang, Platform SSO]
tags: [macOS, Sleutelhanger, Keychain, wachtwoord gewijzigd, login-sleutelhanger, herhaalde pop-ups, Platform SSO, Kerberos, MacBook]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-macos-outlook-teams-cache-herstellen, servicedesk-macbook-macos-bedrijfsnetwerk-wifi-certificaat, sd-mac-filevault-herstelsleutel-opvragen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker zijn zakelijke wachtwoord wijzigt (bijvoorbeeld via een webportaal of een Windows-werkplek) of wanneer een beheerder het Mac-wachtwoord reset, verandert het wachtwoord van de lokale `login`-sleutelhanger (*login keychain*) op macOS niet altijd automatisch mee. Het gevolg is een stroom aan pop-ups zoals `macOS wil de sleutelhanger 'Inloggen' gebruiken` bij het opstarten van Outlook, Teams, Chrome of Wi-Fi. Met dit artikel herstel je de synchronisatie veilig zonder onnodig dataverlies.

> [!VERIFIEER]
> Werk je in een omgeving met **Platform SSO**, **Jamf Connect** of **Kerberos SSO-extensie**? Laat het wachtwoord bij voorkeur via die extensie synchroniseren voordat je handmatig een sleutelhanger aanpast of opnieuw aanmaakt.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Pop-up `Geef het wachtwoord voor de sleutelhanger 'Inloggen' op` na wachtwoordwijziging | Sleutelhanger gebruikt nog het **oude** inlogwachtwoord terwijl macOS het **nieuwe** gebruikt | Werk het wachtwoord van de login-sleutelhanger bij via Sleutelhangertoegang (als oude wachtwoord bekend is) |
| Gebruiker weet het oude wachtwoord niet meer | Oude sleutelhanger kan niet worden ontgrendeld zonder vorig wachtwoord | Maak een nieuwe standaard-sleutelhanger aan (`Stel mijn standaardsleutelhanger opnieuw in`) en herstart |
| Alleen Outlook of Teams blijft om wachtwoord vragen, niet macOS zelf | Verouderde OAuth-tokens in de sleutelhanger voor Microsoft 365 | Verwijder verouderde Microsoft/ADAL-items uit Sleutelhangertoegang en meld opnieuw aan |
| Pop-up blijft terugkomen na klikken op `Annuleer` | Annuleren ontgrendelt de sleutelhanger niet; elke achtergronddienst vraagt het opnieuw | Voer de definitieve wachtwoordupdate of reset van de sleutelhanger uit |

## Stappenplan

### Scenario A: Gebruiker weet het oude wachtwoord nog (voorkeur)

1. Open **Sleutelhangertoegang** (*Keychain Access*) via Spotlight (`Cmd + Spatie` > typ `Sleutelhangertoegang`). Kies op macOS Sequoia zo nodig `Open Sleutelhangertoegang` wanneer het scherm van de Wachtwoorden-app verschijnt.
2. Selecteer links onder `Standaardsleutelhangers` de sleutelhanger **`Inloggen`** (*login*).
3. Klik in de menubalk bovenaan op `Wijzig` (*Edit*) > `Wijzig wachtwoord voor sleutelhanger 'Inloggen'...`.
4. Vul bij `Huidig wachtwoord` het **oude** wachtwoord in en bij `Nieuw wachtwoord` en `Controleer` het **nieuwe** macOS-inlogwachtwoord.
5. Klik op `OK`, herstart de MacBook en controleer of de pop-ups wegblijven.

### Scenario B: Oude wachtwoord is onbekend (nieuwe sleutelhanger aanmaken)

1. Waarschuw de gebruiker eerst: lokaal opgeslagen Wi-Fi-wachtwoorden en app-inloggegevens in de oude login-sleutelhanger moeten eenmalig opnieuw worden ingevoerd (opgeslagen bestanden en documenten blijven volledig intact).
2. Open **Sleutelhangertoegang** > menubalk `Sleutelhangertoegang` > `Instellingen...` (of `Voorkeuren...`).
3. Klik op **`Stel mijn standaardsleutelhanger opnieuw in`** (*Reset My Default Keychains*) en vul het **huidige** macOS-inlogwachtwoord in.
4. De oude sleutelhanger wordt gearchiveerd (niet direct vernietigd) en er wordt een schone `Inloggen`-sleutelhanger aangemaakt die gekoppeld is aan het huidige wachtwoord.
5. **Herstart de MacBook** direct zodat alle achtergrondprocessen de nieuwe sleutelhanger gebruiken.

Je kunt via Terminal op de MacBook snel controleren welke sleutelhangers actief zijn en of de login-sleutelhanger ontgrendeld is:

```bash safe
security list-keychains
security show-keychain-info ~/Library/Keychains/login.keychain-db
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0421
Aanmelder        : E. de Boer (Communicatie)
Toestel          : MacBook Pro M3 (macOS 15.2)
Klacht           : Sinds wachtwoordwijziging via webportaal verschijnen continu pop-ups "macOS wil de sleutelhanger 'Inloggen' gebruiken".

Actie:
- Gecontroleerd dat gebruiker het vorige wachtwoord nog wist.
- Sleutelhangertoegang geopend > "Inloggen" geselecteerd > Wijzig > Wijzig wachtwoord voor sleutelhanger 'Inloggen'.
- Oude wachtwoord ingevoerd en bijgewerkt naar het nieuwe zakelijke wachtwoord.
- MacBook herstart; Outlook, Teams, Chrome en Wi-Fi verbinden zonder enige sleutelhanger-melding.
Status           : Opgelost
```

## Veelvoorkomende fouten

- Meteen de hele sleutelhanger resetten terwijl de gebruiker het oude wachtwoord nog weet en het wachtwoord eenvoudig had kunnen bijwerken.
- Vergeten de MacBook na het bijwerken of resetten van de sleutelhanger te herstarten, waardoor lopende achtergrondprocessen de oude vergrendelde sleutelhanger blijven aanspreken.
- De gebruiker het nieuwe wachtwoord laten invullen in de pop-up zelf; die pop-up vraagt juist om het *oude* sleutelhangerwachtwoord en blijft daardoor weigeren.
- Vergeten na een reset te controleren of bedrijfs-Wi-Fi of VPN-inloggegevens opnieuw moeten worden opgeslagen.

## Controle achteraf

- Herstart de MacBook samen met de gebruiker en laat hem opnieuw inloggen.
- Open Chrome/Safari, Microsoft Outlook en Microsoft Teams om te verifiëren dat er geen sleutelhanger-pop-ups meer verschijnen.
- Controleer bij gebruik van Platform SSO of Kerberos SSO of het groene synchronisatie-icoon in de menubalk aangeeft dat het wachtwoord synchroon loopt.
---
id: sd-mac-schermopname-rechten-teams-zoom
title: macOS blokkeert schermdelen in Teams/Zoom: Privacy & Beveiliging toestemming geven
category: servicedesk
subcategory: Mobiel en macOS
description: Los geblokkeerd schermdelen op macOS op door Microsoft Teams, Zoom of browsers de juiste machtiging voor Scherm- en systeemaudio-opname te geven in Systeeminstellingen.
kind: troubleshooting
platform: macOS
difficulty: beginner
tech: [macOS, Microsoft Teams, Zoom, TCC]
tags: [macOS, schermopname, schermdelen, Privacy en Beveiliging, Microsoft Teams, Zoom, TCC, toestemming, MacBook]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-macos-outlook-teams-cache-herstellen, sd-mac-keychain-wachtwoord-veranderd-popups, sd-mac-printer-smb-share-verbinden]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op macOS beschermt het TCC-mechanisme (*Transparency, Consent, and Control*) het scherm, de camera en de microfoon tegen ongewenste toegang door apps. Bij een nieuwe MacBook of na een grote update van Microsoft Teams, Zoom of Chrome kunnen gebruikers hun scherm niet delen (ze zien alleen hun bureaubladachtergrond of een zwart scherm). Met dit stappenplan herstel je de privacyrechten snel en voorkom je dat een lopende vergadering onnodig lang stilligt.

> [!VERIFIEER]
> Op macOS Sequoia (15) vraagt het besturingssysteem periodiek (maandelijks) opnieuw bevestiging voor schermopname. Als een gebruiker per ongeluk op `Niet toestaan` klikt, moet de schakelaar handmatig in `Systeeminstellingen` worden hersteld.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Deelnemers zien alleen de bureaubladachtergrond of een leeg venster bij schermdelen | Schermopname-rechten voor Teams/Zoom staan uit | Zet de schakelaar aan onder `Privacy en beveiliging` > `Scherm- en systeemaudio-opname` |
| Schakelaar staat al AAN, maar schermdelen werkt nog steeds niet | App-update heeft de code-handtekening gewijzigd waardoor TCC de oude machtiging niet herkent | Verwijder de app met `-` uit de lijst, voeg opnieuw toe met `+` en herstart de app volledig |
| Schermdelen werkt niet direct na het aanzetten van de schakelaar | macOS past het nieuwe recht pas toe na een volledige herstart van de app | Kies `Stop en open opnieuw` of sluit de app volledig af met `Cmd + Q` |
| Schakelaar is vergrendeld en vraagt om beheerderswachtwoord | Gebruiker heeft een standaardaccount en MDM staat wijziging door standaardgebruikers niet toe | Controleer of MDM `AllowStandardUserToSetSystemService` toestaat; schakel anders 2e lijn in |

## Stappenplan

1. **Open de juiste privacy-instelling:** laat de gebruiker linksboven op het **Apple-menu (``)** klikken > `Systeeminstellingen` (*System Settings*) > `Privacy en beveiliging` (*Privacy & Security*).
2. **Ga naar Schermopname:** scroll omlaag en klik op **`Scherm- en systeemaudio-opname`** (*Screen & System Audio Recording*, op oudere macOS-versies `Schermopname`).
3. **Schakel de app in:** zoek `Microsoft Teams`, `zoom.us` (of `Google Chrome` / `Microsoft Edge` bij webvergaderingen) en zet de schakelaar op **AAN**. Bevestig indien gevraagd met Touch ID of het Mac-inlogwachtwoord.
4. **Herstart de app volledig:** klik op `Stop en open opnieuw` wanneer macOS daarom vraagt. Verschijnt die knop niet, sluit de app dan volledig af met `Cmd + Q` (alleen het rode kruisje is niet genoeg op macOS) en open de app opnieuw.
5. **Herstel een vastgelopen machtiging (indien schakelaar al aan stond):**
   - Selecteer de app in de lijst `Scherm- en systeemaudio-opname` en klik onderaan op het **`-`**-teken om de oude vermelding te verwijderen.
   - Klik op **`+`**, blader naar `/Applications` (`Apps`), selecteer `Microsoft Teams` (of `zoom.us`) en klik op `Open`.
   - Sluit de app met `Cmd + Q` en start opnieuw op.

Alleen wanneer de GUI-lijst corrupt blijft en de gebruiker/beheerder Terminal-toegang heeft, kan de TCC-toestemming voor een specifieke app schoon worden gereset (hierna vraagt macOS opnieuw om toestemming):

```bash safe
tccutil reset ScreenCapture com.microsoft.teams2
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0438
Aanmelder        : N. Bakker (Advies)
Toestel          : MacBook Air M2 (macOS 15.1)
Klacht           : Kan geen PowerPoint of venster delen in Microsoft Teams; alleen eigen achtergrond is zichtbaar.

Diagnose en actie:
- In Systeeminstellingen > Privacy en beveiliging > Scherm- en systeemaudio-opname stond Microsoft Teams al op AAN (verouderde vermelding van na Teams-update).
- Oude vermelding met "-" verwijderd en Microsoft Teams via "+" opnieuw toegevoegd uit /Applications.
- Teams volledig afgesloten met Cmd + Q en opnieuw geopend.
- Proefvergadering gestart: zowel volledig scherm als los PowerPoint-venster delen werkt weer direct.
Status           : Opgelost (First Time Fix)
```

## Veelvoorkomende fouten

- Alleen het venster van Teams of Zoom sluiten met het rode bolletje in plaats van de applicatie echt af te sluiten met `Cmd + Q`.
- De gebruiker naar `Camera` of `Microfoon` sturen terwijl het probleem specifiek bij `Scherm- en systeemaudio-opname` zit.
- Vergeten dat bij deelname via de browser (Teams/Zoom in Chrome of Edge) de **browser** zelf toestemming moet hebben voor schermopname, niet de desktop-app.
- `tccutil reset ScreenCapture` uitvoeren zonder bundle-ID, waardoor de schermopnamerechten voor *alle* apps op de Mac worden gewist.

## Controle achteraf

- Laat de gebruiker een korte testvergadering starten (bijvoorbeeld `Nu vergaderen` in Teams) en een willekeurig venster delen om te controleren dat de voorvertoning zichtbaar is.
- Controleer desgewenst direct of `Camera` en `Microfoon` onder `Privacy en beveiliging` ook op AAN staan voor dezelfde vergaderapp.
- Noteer in het ticket of een volledige verwijdering/hertoevoeging nodig was en of de gebruiker zonder beheerdersrechten zelf de schakelaar kon bedienen.
---
id: sd-mac-printer-smb-share-verbinden
title: Netwerkschijf (SMB) of zakelijke printer koppelen op macOS vanaf de servicedesk
category: servicedesk
subcategory: Mobiel en macOS
description: Koppel een zakelijke SMB-netwerkschijf of netwerkprinter op macOS via Finder en Systeeminstellingen en los veelvoorkomende aanmeld- en verbindingsfouten op.
kind: procedure
platform: macOS
difficulty: gemiddeld
tech: [macOS, SMB, CUPS, AirPrint]
tags: [macOS, SMB, netwerkschijf, Finder, printer koppelen, IPP, LPD, Sleutelhanger, VPN, MacBook]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-macbook-macos-bedrijfsnetwerk-wifi-certificaat, sd-mac-keychain-wachtwoord-veranderd-popups, sd-mac-schermopname-rechten-teams-zoom]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Mac-gebruikers in een Windows-georiënteerde bedrijfsomgeving hebben regelmatig toegang nodig tot een centrale afdelingsschijf (SMB-share) of een zakelijke netwerkprinter (zoals een Follow-Me-printer of afdelingsprinter). Omdat macOS anders omgaat met schijfpaden (`smb://` met voorwaartse schuine strepen) en printerstuurprogramma's (AirPrint / IPP / SMB), helpt deze procedure je om de koppeling in één keer foutloos op te zetten.

> [!VERIFIEER]
> Gebruik op thuiswerkplekken altijd eerst de zakelijke VPN voordat je verbinding maakt met een interne fileserver of printserver. Vraag bij de klant of interne documentatie altijd het juiste FQDN-pad (bijvoorbeeld `smb://fs01.bedrijf.local/Afdeling`) en het ondersteunde printprotocol op.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Melding `Er heeft zich een probleem voorgedaan bij de verbinding met de server` | Verkeerd pad (backslashes `\` gebruikt), VPN niet verbonden of DNS lost hostnaam niet op | Gebruik `smb://server.domein/share`, controleer VPN en test bereikbaarheid met `nc -vz` |
| Aanmeldscherm blijft schudden bij verbinden met SMB-share | Verkeerde gebruikersnaamnotatie of oud wachtwoord in Sleutelhanger | Gebruik `DOMEIN\gebruikersnaam` of `gebruiker@domein.nl` en controleer Sleutelhanger |
| Printer wordt toegevoegd maar printtaken blijven op `Vastgehouden voor authenticatie` | Zakelijke printwachtrij vereist AD-inloggegevens die nog niet zijn ingevoerd | Klik op het ververs-icoon naast de taak in de printwachtrij en vul AD-inloggegevens in |
| Printer drukt blanco pagina's of vreemde tekens af | Verkeerd printerstuurprogramma (Generic PostScript i.p.v. fabrikantdriver of AirPrint) | Verwijder de printer en voeg opnieuw toe met `AirPrint` of het officiële PPD-stuurprogramma |

## Stappenplan

### Deel 1: Netwerkschijf (SMB) koppelen via Finder

1. **Controleer netwerk/VPN:** verifieer dat de MacBook op het bedrijfsnetwerk of de zakelijke VPN zit.
2. **Open Verbind met server:** klik op het bureaublad (zodat `Finder` linksboven in de menubalk staat) en druk op **`Cmd + K`** (of menu `Ga` > `Verbind met server...`).
3. **Voer het SMB-pad in:** typ het volledige pad met voorwaartse schuine strepen, bijvoorbeeld `smb://fs01.bedrijf.local/Financien`. Klik op het `+`-teken om het pad als favoriet op te slaan en klik op `Verbind`.
4. **Meld aan:** kies `Geregistreerde gebruiker`, vul de zakelijke gebruikersnaam (`DOMEIN\gebruikersnaam` of UPN) en het wachtwoord in, en vink desgewenst `Bewaar dit wachtwoord in mijn sleutelhanger` aan.
5. **Automatisch koppelen bij opstarten (optioneel):** ga naar `Systeeminstellingen` > `Algemeen` > `Inlogonderdelen en extensies` > sleep de gekoppelde schijf uit Finder naar `Open bij inloggen`.

### Deel 2: Zakelijke netwerkprinter toevoegen

1. Open `Systeeminstellingen` > `Printers en scanners` > klik op `Voeg printer, scanner of fax toe...`.
2. **Via IP (IPP/LPD):** klik op het tabblad met het wereldbol-icoon (`IP`). Vul het FQDN of IP-adres van de printserver/printer in, kies het voorgeschreven protocol (meestal `Internet Printing Protocol - IPP` of `Line Printer Daemon - LPD`) en vul de exacte wachtrijnaam in.
3. **Kies het stuurprogramma:** laat bij voorkeur `AirPrint` staan of kies via `Selecteer software...` het vooraf geïnstalleerde fabrikantstuurprogramma. Klik op `Voeg toe` en druk een testpagina af.

Met deze veilige Terminal-commando's controleer je snel actieve SMB-koppelingen, poortbereikbaarheid en geconfigureerde printers:

```bash safe
smbutil statshares -a
nc -vz fs01.bedrijf.local 445
lpstat -p
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0452
Aanmelder        : S. van der Meer (Marketing)
Toestel          : MacBook Pro M3 (macOS 15.2)
Aanvraag         : Afdelingsschijf Marketing en Follow-Me printer koppelen op nieuwe MacBook.

Actie:
- Gecontroleerd dat zakelijke VPN actief was.
- Via Finder (Cmd + K) verbonden met smb://fs01.bedrijf.local/Marketing met domeinaccount en toegevoegd aan favorieten.
- Via Systeeminstellingen > Printers en scanners > IP de Follow-Me printserver toegevoegd via IPP met wachtrij "FollowMe-Color" en driver AirPrint.
- Testpagina verstuurd en na eenmalige AD-authenticatie in de printwachtrij succesvol opgehaald bij de multifunctionele printer.
Status           : Opgelost
```

## Veelvoorkomende fouten

- Windows-paden met backslashes (`\\fs01\Marketing`) rechtstreeks kopiëren in Finder; macOS vereist `smb://fs01.bedrijf.local/Marketing`.
- Vergeten om bij een thuiswerkende medewerker eerst te controleren of de VPN-verbinding daadwerkelijk actief is.
- De printer toevoegen zonder wachtrijnaam bij een centrale printserver, waardoor taken wel worden verzonden maar nooit in de juiste wachtrij belanden.
- Opgeslagen wachtwoorden in de Sleutelhanger niet bijwerken na een wachtwoordwijziging, wat direct leidt tot `Vastgehouden voor authenticatie` of een account-lockout in Active Directory.

## Controle achteraf

- Laat de gebruiker een klein testbestand openen (en bij schrijfrechten een tijdelijke testmap aanmaken en verwijderen) op de gekoppelde SMB-share.
- Druk een testpagina af naar de gekoppelde printer en controleer in `lpstat -p` of de printwachtrij dat de taak foutloos is verwerkt.
- Leg in het ticket het exacte SMB-pad en de gebruikte printerwachtrij vast voor toekomstige naslag.
---
id: sd-mac-filevault-herstelsleutel-opvragen
title: FileVault-herstel op macOS ondersteunen met herstelsleutel uit MDM (Intune/Jamf)
category: servicedesk
subcategory: Mobiel en macOS
description: Help medewerkers weer toegang te krijgen tot een vergrendelde MacBook met FileVault-schijfversleuteling door veilig de persoonlijke herstelsleutel uit Intune of Jamf Pro op te vragen.
kind: procedure
platform: macOS
difficulty: gevorderd
tech: [macOS, FileVault, Microsoft Intune, Jamf Pro]
tags: [macOS, FileVault, herstelsleutel, schijfversleuteling, Intune, Jamf Pro, MDM, wachtwoordherstel, MacBook, herstelmodus]
wp: [B1-K1-W2, B1-K3-W2]
related: [sd-mac-keychain-wachtwoord-veranderd-popups, verloren-bedrijfslaptop-eerste-melding, servicedesk-macbook-macos-bedrijfsnetwerk-wifi-certificaat]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zakelijke MacBooks zijn standaard beveiligd met **FileVault**-schijfversleuteling, waarbij de persoonlijke herstelsleutel (*Personal Recovery Key*, PRK) automatisch wordt opgeslagen in het MDM-platform (zoals Microsoft Intune of Jamf Pro). Wanneer een gebruiker zijn inlogwachtwoord is vergeten, het wachtwoord na een wijziging niet meer wordt geaccepteerd bij het opstartscherm, of de MacBook in de herstelmodus om de FileVault-sleutel vraagt, kun je met deze procedure de toegang veilig en aantoonbaar herstellen.

> [!VERIFIEER]
> Een FileVault-herstelsleutel geeft volledige toegang tot alle versleutelde gegevens op de MacBook. Verifieer daarom altijd strikt de identiteit van de medewerker en controleer of het serienummer van de MacBook op zijn naam staat in de CMDB/MDM voordat je de sleutel voorleest. Stuur een herstelsleutel nooit onversleuteld via e-mail of chat.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Inlogscherm weigert wachtwoord en toont optie `Stel wachtwoord opnieuw in met herstelsleutel` | Vergeten lokaal wachtwoord of niet-gesynchroniseerde wachtwoordwijziging | Haal de persoonlijke herstelsleutel op uit Intune of Jamf Pro en begeleid de reset |
| MacBook start op in macOS-herstelmodus en vraagt om FileVault-sleutel | Herstel na OS-update of opstartprobleem op versleuteld volume | Laat de gebruiker de 24-tekens herstelsleutel (6 groepen van 4 tekens) invoeren |
| Geen herstelsleutel zichtbaar in Intune of Jamf Pro | FileVault-escrow is mislukt of FileVault is buiten MDM om aangezet | Escaleer naar 2e lijn (Werkplekbeheer); zonder geldige sleutel of wachtwoord is schijfdata niet te ontsleutelen |
| Herstelsleutel wordt geweigerd bij invoer | Typefout (bijvoorbeeld `0` vs `O` of `1` vs `I`) of verkeerd toetsenbordindeling (QWERTY/AZERTY) | Laat de gebruiker het toetsenbordicoon rechtsboven controleren en spel de sleutel fonetisch per groep |

## Stappenplan

1. **Identiteit en eigendom verifiëren:** controleer de identiteit van de gebruiker conform het servicedeskbeleid en vraag het **serienummer** op (te vinden op de onderzijde van de MacBook of op de asset-sticker). Verifieer in CMDB/MDM dat het toestel aan deze medewerker is toegewezen.
2. **Herstelsleutel opvragen in MDM:**
   - **Microsoft Intune:** open `intune.microsoft.com` > `Apparaten` > `macOS` > zoek het apparaat op naam of serienummer > klik in het linkermenu op **`Herstelsleutels`** (*Recovery keys*) > klik op `Herstelsleutel tonen`.
   - **Jamf Pro:** open Jamf Pro > `Computers` > zoek het apparaat > tabblad `Inventory` > **`Disk Encryption`** > lees de `Personal Recovery Key` uit (vereist de juiste auditor/servicedeskrol).
3. **Gebruiker begeleiden bij het invoeren:**
   - Op het inlogscherm: na drie mislukte pogingen verschijnt de melding `Als u uw wachtwoord bent vergeten, kunt u het opnieuw instellen met uw herstelsleutel`. Klik op het pijltje ernaast.
   - Laat de gebruiker de herstelsleutel (formaat `XXXX-XXXX-XXXX-XXXX-XXXX-XXXX`, inclusief of zonder streepjes afhankelijk van het veld) rustig overtypen; spel verwarrende tekens fonetisch (bijv. *Alfa, Bravo, cijfer nul*).
   - Laat de gebruiker een nieuw inlogwachtwoord instellen dat voldoet aan het wachtwoordbeleid.
4. **Roteer de herstelsleutel na gebruik:** zodra de gebruiker weer is ingelogd en verbinding heeft met internet, is het best practice (en vaak verplicht door securitybeleid) om de gebruikte herstelsleutel te roteren:
   - In **Microsoft Intune:** open het apparaat > klik bovenaan op **`FileVault-herstelsleutel roteren`** (*Rotate FileVault recovery key*).
   - Controleer op de MacBook desgewenst de FileVault-status met een veilig leescommando:

```bash safe
fdesetup status
```

## Voorbeeld

```text output
Meldingsnummer   : M2612-0471
Aanmelder        : J. Smit (Architectuur)
Toestel          : MacBook Pro 14" (Serienummer: C02XXXXXXX, beheerd in Intune)
Klacht           : Kan na terugkomst van vakantie niet meer inloggen op MacBook; wachtwoord wordt geweigerd bij FileVault-scherm.

Actie:
- Identiteit geverifieerd via Teams-videogesprek (telefoon) met bedrijfsbadge en controle serienummer in Intune.
- In Intune > Apparaten > macOS > Herstelsleutels de FileVault-herstelsleutel opgevraagd en telefonisch per groep van 4 tekens voorgelezen (niet via chat/mail verstuurd).
- Gebruiker heeft via de herstelsleutel het lokale wachtwoord opnieuw ingesteld en kon weer inloggen.
- In Intune "FileVault-herstelsleutel roteren" uitgevoerd zodat de uitgesproken sleutel direct wordt vervangen.
- Sleutelhanger-meldingen na inloggen verholpen door standaardsleutelhanger opnieuw in te stellen.
Status           : Opgelost
```

## Veelvoorkomende fouten

- De FileVault-herstelsleutel in het ticket, via e-mail of in een Teams-chat plakken, waardoor de sleutel blijvend leesbaar blijft in logs en mailboxen.
- Vergeten de herstelsleutel na uitgifte te roteren in Intune/Jamf, waardoor een eenmaal uitgesproken sleutel geldig blijft.
- Geen rekening houden met een afwijkende toetsenbordindeling (zoals US vs. Nederlands/Belgisch) op het pre-boot FileVault-scherm.
- Vergeten dat na een wachtwoordreset via FileVault de macOS Sleutelhanger (*login keychain*) nog op het oude wachtwoord kan staan en dus mogelijk opnieuw moet worden ingesteld.

## Escalatie en afronding

- Controleer samen met de gebruiker dat hij volledig is ingelogd, dat Wi-Fi/VPN werkt en dat er geen blijvende Sleutelhanger-pop-ups optreden.
- Leg in het ticket vast **hoe** de identiteit is geverifieerd, **dat** de herstelsleutel is uitgegeven en **dat** de rotatie in MDM is gestart (noteer nooit de sleutel zelf in het ticket!).
- Escaleer direct naar de 2e lijn (Werkplekbeheer / Mac-beheer) als er geen geldige herstelsleutel in Intune/Jamf staat of als het systeem na het invoeren van de juiste sleutel blijft hangen in een herstelloop.

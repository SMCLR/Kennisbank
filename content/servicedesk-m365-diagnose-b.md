---
id: servicedesk-sharepoint-verkenner-sync-vastgelopen
title: SharePoint-synchronisatie in Verkenner vastgelopen oplossen
category: servicedesk
subcategory: Microsoft 365 & OneDrive
description: Stappenplan om een vastgelopen SharePoint-bibliotheek in Windows Verkenner via de OneDrive-syncclient te diagnosticeren en veilig te herstellen.
kind: troubleshooting
platform: Windows 11 / Microsoft 365
difficulty: gemiddeld
tech: [SharePoint Online, OneDrive, Windows Verkenner, PowerShell]
tags: [sharepoint, onedrive, verkenner, synchronisatie, sync vastgelopen, file explorer, padlengte, onedrive reset, bibliotheek, servicedesk, m365, bestanden]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [servicedesk-onedrive-gedeelde-map-rechtenfout-diagnose, email-outlook-problemen-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn Synchronisatieproblemen in OneDrive en SharePoint oplossen | https://learn.microsoft.com/en-us/sharepoint/troubleshoot/sync/sync-issues | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit stappenplan wanneer gebruikers melden dat gesynchroniseerde SharePoint-mappen in Windows Verkenner blijven hangen op "Wijzigingen verwerken", een rood kruis tonen of nieuwe bestanden van collega's niet bijwerken. Je voorkomt dataverlies door eerst niet-gesynchroniseerde lokale wijzigingen veilig te stellen voordat je de OneDrive-client herstelt.

## Diagnose en veelvoorkomende oorzaken

Controleer eerst het OneDrive-wolkje in het systeemvak en vergelijk de status met onderstaande tabel.

| Symbool of symptoom | Waarschijnlijke oorzaak | Eerste controle |
| --- | --- | --- |
| Blauwe pijlen blijven uren draaien | Meer dan 300.000 items of vergrendeld Office-bestand | Bekijk totaal aantal bestanden en open Office-apps |
| Rood kruis op map of bestand | Pad langer dan 400 tekens of ongeldige tekens (`* : < > ? / \ |`) | Klik op OneDrive-icoon en lees de bestandsmelding |
| Grijs wolkje met streep | Gebruiker is afgemeld of MFA-token is verlopen | Klik op Aanmelden en controleer Entra ID-status |
| Alleen enkele bestanden missen | Dubbele koppeling (Sync en Snelkoppeling) of uitchecken vereist | Controleer in SharePoint Web of versiebeheer blokkeert |

## Stappenplan voor herstel

1. **Controleer niet-gesynchroniseerde bestanden**: vergelijk recent gewijzigde bestanden op de werkplek met SharePoint Online in de browser. Kopieer lokale wijzigingen die nog niet online staan tijdelijk naar `C:\Temp\Backup-Sync`.
2. **Zoek te lange paden en ongeldige bestandsnamen** in de lokale SharePoint-map met PowerShell:

```powershell safe
$syncRoot = "$env:USERPROFILE\Contoso"
Get-ChildItem -Path $syncRoot -Recurse -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName.Length -gt 240 -or $_.Name -match '[<>:"/\\|?*]' } |
    Select-Object Length, FullName |
    Format-Table -AutoSize
```

3. **Sluit Office-processen en reset de OneDrive-client** (dit wist de sync-cache zonder lokale bestanden te verwijderen):

```cmd change
taskkill /f /im OneDrive.exe
"%LOCALAPPDATA%\Microsoft\OneDrive\OneDrive.exe" /reset
```

4. Start OneDrive na 2 minuten handmatig als het icoon niet automatisch terugkomt:

```cmd safe
"%LOCALAPPDATA%\Microsoft\OneDrive\OneDrive.exe"
```

5. **Koppel de bibliotheek opnieuw** als alleen een specifieke SharePoint-map blijft hangen: kies in OneDrive-instellingen bij Account voor **Synchronisatie stoppen**, hernoem de oude lokale map naar `_oud` en koppel opnieuw via **Snelkoppeling toevoegen aan OneDrive** of **Synchroniseren**.

> [!VERIFIEER] Controleer het installatiepad van `OneDrive.exe` bij machine-brede installaties (`C:\Program Files\Microsoft OneDrive\OneDrive.exe`). Voor bibliotheken boven circa 100.000 tot 300.000 items adviseert Microsoft om deelbibliotheken of **Snelkoppeling toevoegen aan OneDrive** te gebruiken in plaats van volledige sync.

## Voorbeeld

Op werkstation `WS-014` (`contoso.local`) blijft de SharePoint-map `Projecten-2026` hangen op "Wijzigingen verwerken". Het PowerShell-onderzoek levert onderstaande uitvoer op:

```text output
Length FullName
------ --------
   268 C:\Users\j.devries\Contoso\Projecten-2026\Klanten\Gemeente_Noord\Aanbesteding\Bijlagen_Definitief\Concept_Begroting_2026_v14.xlsx
   251 C:\Users\j.devries\Contoso\Projecten-2026\Klanten\Gemeente_Noord\Aanbesteding\Bijlagen_Definitief\Offerte_Definitief_2026.docx
```

Na het inkorten van de mapnamen in SharePoint Web en het uitvoeren van `OneDrive.exe /reset` rondt de synchronisatie binnen 3 minuten af.

## Veelvoorkomende fouten

- De lokale SharePoint-map direct verwijderen voordat is gecontroleerd of nieuwe lokale bestanden al in SharePoint Web staan, wat tot permanent dataverlies leidt.
- Zowel **Synchroniseren** als **Snelkoppeling toevoegen aan OneDrive** gebruiken op dezelfde bibliotheek, waardoor conflicten en dubbele mappen ontstaan.
- Een hele site met honderdduizenden bestanden synchroniseren terwijl de gebruiker slechts een enkele submap nodig heeft.
- Vergeten om openstaande Word- of Excel-processen te sluiten waardoor Office-cachebestanden de synchronisatie blijven blokkeren.

## Controle achteraf

Maak een leeg testbestand `sync-test.txt` aan in de gesynchroniseerde map in Verkenner. Controleer of het groene vinkje binnen enkele seconden verschijnt en of het bestand zichtbaar is in SharePoint Online in de browser; verwijder het testbestand daarna weer en noteer de oorzaak in het ticket.
---
id: servicedesk-onedrive-gedeelde-map-rechtenfout-diagnose
title: OneDrive gedeelde map rechtenfout diagnosticeren
category: servicedesk
subcategory: Microsoft 365 & OneDrive
description: Diagnosehandleiding voor toegangsweigeringen, alleen-lezen mappen en kapotte deellinks bij gedeelde OneDrive- en SharePoint-mappen.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: gemiddeld
tech: [OneDrive, SharePoint Online, Microsoft Entra ID, PowerShell]
tags: [onedrive, gedeelde map, rechtenfout, toegang geweigerd, access denied, alleen lezen, sharepoint rechten, machtigingen, deellink, servicedesk, m365, extern delen]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [servicedesk-sharepoint-verkenner-sync-vastgelopen, aanmelden-domeinverbinding-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn Delen en machtigingen beheren in SharePoint en OneDrive | https://learn.microsoft.com/en-us/sharepoint/manage-sharing-settings | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze diagnosehandleiding wanneer een gebruiker een gedeelde OneDrive- of SharePoint-map niet kan openen (`Toegang geweigerd`), bestanden alleen-lezen zijn of een deellink foutmeldingen geeft. Je achterhaalt systematisch of de oorzaak ligt bij het aangemelde account, verbroken overerving of tenantbeleid.

## Diagnosematrix voor rechtenfouten

| Melding of symptoom | Waarschijnlijke oorzaak | Controlepunt |
| --- | --- | --- |
| Toegang geweigerd in browser | Aangemeld met verkeerd account of rechten ingetrokken | Test in InPrivate-venster met zakelijk UPN |
| Map is plots alleen-lezen | Deellink staat op Alleen weergeven of uitchecken staat aan | Controleer **Toegang beheren** en bibliotheekinstellingen |
| Extern delen werkt niet | Gastaccount niet geaccepteerd of domein geblokkeerd | Controleer SharePoint Admin Center en Entra ID-gasten |
| Werkt wel online, niet in Verkenner | Verouderde Office-referenties of verkeerde OneDrive-koppeling | Controleer Windows Referentiebeheer en OneDrive-account |

## Stappenplan voor analyse en herstel

1. **Verifieer het actieve account**: laat de gebruiker de link openen in een nieuw InPrivate-venster en aanmelden met het volledige zakelijke e-mailadres (`gebruiker@contoso.local`). Zo sluit je verwisseling met een prive Microsoft-account uit.
2. **Controleer effectieve machtigingen in de webinterface**: open als eigenaar of SharePoint-beheerder de map, kies **Toegang beheren** -> **Geavanceerde instellingen** -> **Machtigingen controleren** en vul het account van de gebruiker in.
3. **Controleer gedeelde toegang via PowerShell** (voor tweedelijns beheerders met SharePoint Online Management Shell):

```powershell safe
Connect-SPOService -Url "https://contoso-admin.sharepoint.com"
Get-SPOSite -Identity "https://contoso.sharepoint.com/sites/Financien" |
    Select-Object Url, SharingCapability, LockState
Get-SPOUser -Site "https://contoso.sharepoint.com/sites/Financien" -LoginName "m.bakker@contoso.local" |
    Select-Object LoginName, IsSiteAdmin, Groups
```

4. **Herstel de rechten volgens het least-privilege principe**: verwijder conflicterende losse deellinks, voeg de gebruiker toe aan de juiste beveiligingsgroep (bijvoorbeeld `Financien-Leden` met **Bewerken**) en voorkom unieke rechten op losse submappen waar mogelijk.
5. **Ververs lokale referenties** als de gebruiker online wel rechten heeft maar Office of Verkenner blijft weigeren: meld af in Office-apps en wis verouderde `OneDrive`/`Office`-vermeldingen in Windows Referentiebeheer.

```powershell safe
cmdkey /list | Select-String -Pattern "OneDrive|MicrosoftOffice|SharePoint"
```

> [!VERIFIEER] Controleer of het SharePoint-sitebeleid en Entra ID Conditional Access externe deling of onbeheerde apparaten beperken. Voor `Connect-SPOService` is minimaal de rol SharePoint Administrator vereist.

## Voorbeeld

Gebruiker `m.bakker@contoso.local` meldt dat de gedeelde map `Jaarrekening-2026` op `https://contoso.sharepoint.com/sites/Financien` alleen-lezen is in Verkenner. De controle levert het volgende beeld op:

```text output
Url                                              SharingCapability                LockState
---                                              -----------------                ---------
https://contoso.sharepoint.com/sites/Financien   ExternalUserSharingOnly          Unlock

LoginName              IsSiteAdmin Groups
---------              ----------- ------
m.bakker@contoso.local       False {Financien-Bezoekers}
```

De gebruiker stond in de groep `Financien-Bezoekers` (Alleen lezen) in plaats van `Financien-Leden`. Na verplaatsing naar de juiste groep en het herstarten van OneDrive werkt bewerken direct.

## Veelvoorkomende fouten

- Gebruikers direct **Volledig beheer** geven in plaats van **Bewerken**, waardoor ze per ongeluk rechten of de bibliotheekstructuur kunnen aanpassen.
- Alleen testen met een eigen beheerdersaccount en daardoor niet zien wat de eindgebruiker ervaart.
- Extra deellinks aanmaken bovenop bestaande kapotte machtigingen, wat het rechtenbeheer onoverzichtelijk maakt.
- Vergeten te controleren of een bestand is uitgecheckt door een collega of geblokkeerd wordt door een bewaarbeleid (retention label).

## Controle achteraf

Laat de gebruiker in een InPrivate-browservenster en via Windows Verkenner een proefbewerking uitvoeren in een testdocument in de gedeelde map. Bevestig dat opslaan foutloos lukt en documenteer de groepswijziging in TOPdesk.
---
id: servicedesk-office-addin-crash-herstelprocedure
title: Office-invoegtoepassing veroorzaakt crash herstellen
category: servicedesk
subcategory: Microsoft 365 & Office
description: Herstelprocedure om crashende Microsoft 365-apps zoals Outlook, Excel en Word te isoleren en defecte COM- of web-invoegtoepassingen veilig uit te schakelen.
kind: procedure
platform: Windows 11 / Microsoft 365 Apps
difficulty: beginner
tech: [Microsoft 365 Apps, Outlook, Excel, Windows Register]
tags: [office, add-in, invoegtoepassing, crash, veilige modus, safe mode, com add-in, outlook crasht, excel vastloper, loadbehavior, servicedesk, m365]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [email-outlook-problemen-diagnosepad, servicedesk-sharepoint-verkenner-sync-vastgelopen, topdesk-meldingen-registreren-eerste-tweedelijn, kennisartikel-schrijven-kb]
status: practice
errorcodes: []
source: Microsoft Support Office-apps openen in de veilige modus op Windows | https://support.microsoft.com/en-us/office/open-office-apps-in-safe-mode-on-a-windows-pc-dedf944a-5f4b-4afb-a453-528af4f7ac72 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze herstelprocedure wanneer Word, Excel of Classic Outlook direct bij het opstarten crasht, bevriest bij het openen van documenten of traag reageert. Door de Office-app eerst in veilige modus te testen, stel je snel vast of een invoegtoepassing (add-in) de boosdoener is zonder direct heel Office opnieuw te installeren.

## Overzicht van invoegtoepassingen en LoadBehavior

| Onderdeel of waarde | Betekenis | Servicedesk-actie |
| --- | --- | --- |
| COM-invoegtoepassing | Lokaal geinstalleerde DLL (bijv. PDF, CRM, Teams) | Isoleren via veilige modus en register |
| Office Web Add-in | Moderne webgebaseerde add-in via M365-beheercentrum | Controleren in Invoegtoepassingen beheren |
| `LoadBehavior = 3` | Wordt automatisch geladen bij opstarten van de app | Tijdelijk naar `0` zetten om crash uit te sluiten |
| `LoadBehavior = 0` | Uitgeschakeld en wordt niet geladen | Controleren of de app hierna stabiel draait |

## Stappenplan voor isolatie en herstel

1. **Test in Veilige modus** (laadt Office zonder COM-invoegtoepassingen):

```cmd safe
outlook.exe /safe
```

Start voor Word of Excel respectievelijk `winword.exe /safe` of `excel.exe /safe`. Crasht de app niet in veilige modus, dan is vrijwel zeker een invoegtoepassing de oorzaak.

2. **Lees recente Office-crashes en actieve COM-add-ins uit** met PowerShell:

```powershell safe
Get-WinEvent -FilterHashtable @{LogName='Application'; Id=1000} -MaxEvents 5 |
    Where-Object { $_.Message -match 'OUTLOOK|EXCEL|WINWORD' } |
    Select-Object TimeCreated, Message

Get-ChildItem "HKCU:\Software\Microsoft\Office\Outlook\Addins" -ErrorAction SilentlyContinue |
    Get-ItemProperty |
    Select-Object PSChildName, FriendlyName, LoadBehavior
```

3. **Schakel verdachte invoegtoepassingen uit**: open in de Office-app **Bestand** -> **Opties** -> **Invoegtoepassingen**, kies onderaan **COM-invoegtoepassingen** -> **Start** en vink niet-Microsoft invoegtoepassingen een voor een uit. Als de app niet meer opent, pas dan de waarde voor de specifieke add-in aan:

```powershell change
Set-ItemProperty -Path "HKCU:\Software\Microsoft\Office\Outlook\Addins\PdfMaker.OfficeAddin" -Name "LoadBehavior" -Value 0
```

4. **Werk de defecte add-in bij of verwijder deze** via **Geinstalleerde apps** in Windows als het probleem reproduceerbaar blijft. Voer bij aanhoudende instabiliteit een **Snel herstellen** (Quick Repair) uit op Microsoft 365 Apps.

> [!VERIFIEER] De nieuwe Outlook voor Windows ondersteunt geen legacy COM-invoegtoepassingen meer en gebruikt uitsluitend Web Add-ins. Controleer ook `HKLM:\SOFTWARE\Microsoft\Office\` en GPO/Intune-beleid als een uitgeschakelde add-in na herstart automatisch terugkomt.

## Voorbeeld

Op werkstation `WS-022` (`contoso.local`) sluit Classic Outlook direct af bij het openen van een nieuw bericht. In veilige modus werkt Outlook probleemloos. De PowerShell-controle toont:

```text output
TimeCreated         Message
-----------         -------
02-12-2026 09:14:22 Faulting application name: OUTLOOK.EXE, version: 16.0.17928.20156
                    Faulting module name: PdfMakerAddin.dll, version: 22.1.4.0

PSChildName           FriendlyName              LoadBehavior
-----------           ------------              ------------
TeamsAddin.FastConnect Microsoft Teams Meeting              3
PdfMaker.OfficeAddin  PDF Creator Office Plugin             3
```

Na het zetten van `LoadBehavior` op `0` voor `PdfMaker.OfficeAddin` en het updaten van de PDF-plugin start Outlook weer zonder fouten.

## Veelvoorkomende fouten

- Direct Microsoft 365 volledig opnieuw installeren voordat de veilige modus is getest, wat onnodig veel tijd kost.
- Een invoegtoepassing alleen in `HKCU` uitschakelen terwijl de add-in machinebreed in `HKLM` of via Intune wordt afgedwongen.
- Vergeten om achtergebleven `OUTLOOK.EXE`- of `EXCEL.EXE`-processen in Taakbeheer te sluiten voordat het register wordt aangepast.
- Een 32-bits invoegtoepassing installeren op een 64-bits Microsoft 365-installatie, wat direct laad- en crashfouten geeft.

## Controle achteraf

Sluit de Office-app volledig af, start deze tweemaal normaal op (zonder `/safe`) en voer de actie uit die eerder tot de crash leidde. Controleer in Logboeken (`Application`) dat er geen nieuwe Event ID `1000`-meldingen verschijnen en bevestig dat benodigde bedrijfsinvoegtoepassingen actief blijven.
---
id: servicedesk-mfa-authenticator-push-komt-niet-aan
title: Microsoft Authenticator MFA-pushmelding komt niet aan
category: servicedesk
subcategory: Identiteit & MFA
description: Diagnosestappen voor servicedeskmedewerkers wanneer een gebruiker geen goedkeuringsmelding ontvangt in de Microsoft Authenticator-app bij aanmelden op Microsoft 365.
kind: troubleshooting
platform: Microsoft Entra ID / iOS & Android
difficulty: beginner
tech: [Microsoft Entra ID, Microsoft Authenticator, MFA, Microsoft Graph]
tags: [mfa, authenticator, pushmelding, push komt niet aan, number matching, entra id, aanmeldlogboek, tweestapsverificatie, meldingen, batterijbesparing, servicedesk, login]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W2]
related: [servicedesk-mfa-nieuw-toestel-telefoon-kwijt-herstel, aanmelden-domeinverbinding-diagnosepad, geen-internet-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn]
status: practice
errorcodes: []
source: Microsoft Learn Problemen met Microsoft Authenticator oplossen | https://learn.microsoft.com/en-us/entra/identity/authentication/troubleshoot-authenticator | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer een gebruiker probeert aan te melden op Microsoft 365, maar de pushmelding (Number Matching) niet verschijnt op de smartphone. Je onderscheidt snel een lokaal telefoon- of netwerkprobleem van een Entra ID-registratiefout zodat de gebruiker direct weer verder kan.

## Oorzaken en directe controles

| Oorzaak | Symptoom bij gebruiker | Directe controle of oplossing |
| --- | --- | --- |
| Meldingen of Focus / Niet storen actief | Geen pop-up, melding staat wel in de app | Open Authenticator handmatig en trek scherm omlaag |
| Batterijbesparing of achtergrondgegevens uit | Push komt te laat of pas na openen app | Schakel batterijoptimalisatie uit voor Authenticator |
| Wifi-firewall of VPN blokkeert push | Werkt niet op kantoorwifi, wel op 4G/5G | Test tijdelijk via mobiele data (4G/5G) |
| Verouderde toestelregistratie in Entra ID | Push gaat naar oud toestel of timeout (`500121`) | Controleer geregistreerde methoden in Entra ID |

## Stappenplan voor diagnose

1. **Gebruik eerst de directe workaround**: laat de gebruiker op het aanmeldscherm kiezen voor **Ik kan mijn Microsoft Authenticator-app nu niet gebruiken** -> **Een verificatiecode gebruiken** en de 6-cijferige code uit de app invoeren. Zo kan de gebruiker bij spoed direct werken terwijl je de oorzaak oplost.
2. **Controleer de smartphone-instellingen**:
   - Open Microsoft Authenticator en veeg omlaag om openstaande goedkeuringsverzoeken op te halen.
   - Controleer of **Meldingen** voor Microsoft Authenticator aan staan en of **Niet storen** / **Focus** uit staat.
   - Schakel wifi tijdelijk uit om te testen via 4G/5G en controleer of **Datum en tijd automatisch instellen** aan staat.
3. **Controleer Entra ID-aanmeldlogboeken en geregistreerde MFA-methoden** met Microsoft Graph PowerShell:

```powershell safe
Connect-MgGraph -Scopes "AuditLog.Read.All", "UserAuthenticationMethod.Read.All"
Get-MgAuditLogSignIn -Filter "userPrincipalName eq 's.jansen@contoso.local'" -Top 5 |
    Select-Object CreatedDateTime, AppDisplayName, @{N='ErrorCode';E={$_.Status.ErrorCode}}, @{N='FailureReason';E={$_.Status.FailureReason}}

Get-MgUserAuthenticationMicrosoftAuthenticatorMethod -UserId "s.jansen@contoso.local" |
    Select-Object DisplayName, DeviceTag, PhoneAppVersion
```

4. **Werk de app bij of registreer opnieuw** als de app-versie sterk verouderd is of de melding naar een oud toestel wordt gestuurd (zie het herstelartikel voor nieuw toestel).

> [!VERIFIEER] Voor het opvragen van aanmeldlogboeken en verificatiemethoden via Microsoft Graph zijn minimaal de Entra ID-rollen Reports Reader en Authentication Administrator nodig. Exacte foutcodes en beleid rond Number Matching kunnen per tenantconfiguratie verschillen.

## Voorbeeld

Gebruiker `s.jansen@contoso.local` ontvangt op werkstation `WS-031` geen pushmelding bij het openen van Outlook Web. De controle in Microsoft Graph geeft de volgende uitvoer:

```text output
CreatedDateTime     AppDisplayName      ErrorCode FailureReason
---------------     --------------      --------- -------------
02-12-2026 10:05:12 Office 365 Exchange    500121 Authentication failed during strong authentication request.

DisplayName      DeviceTag              PhoneAppVersion
-----------      ---------              ---------------
iPhone 12 (oud)  SoftwareTokenActivated 6.7.2
```

De gebruiker was recent overgestapt op een nieuwe telefoon zonder de oude registratie te verwijderen, waardoor pushmeldingen naar het oude toestel bleven gaan.

## Veelvoorkomende fouten

- Direct MFA resetten voordat is getest of handmatig openen van de app of de 6-cijferige verificatiecode al werkt.
- Vergeten dat strikte gasten- of bedrijfs-wifi soms Apple APNs- of Google FCM-pushverkeer blokkeert, terwijl 4G/5G wel werkt.
- Niet controleren of de klok op de smartphone automatisch synchroniseert, waardoor TOTP-codes voortdurend ongeldig zijn.
- Zonder identiteitscontrole wijzigingen doorvoeren aan MFA-methoden bij telefonische verzoeken.

## Controle achteraf

Laat de gebruiker in een InPrivate-browservenster aanmelden op `https://portal.office.com` en een volledige Number Matching-pushmelding goedkeuren zonder de app vooraf te openen. Controleer in Entra ID Sign-in logs dat de status `Success` toont.
---
id: servicedesk-mfa-nieuw-toestel-telefoon-kwijt-herstel
title: MFA herstellen bij nieuw toestel of verloren telefoon
category: servicedesk
subcategory: Identiteit & MFA
description: Veilige herstelprocedure voor de servicedesk om MFA-registraties in Microsoft Entra ID opnieuw in te stellen of een Temporary Access Pass uit te geven na toestelwissel of verlies.
kind: procedure
platform: Microsoft Entra ID / Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Entra ID, Microsoft Authenticator, Temporary Access Pass, Microsoft Graph]
tags: [mfa reset, nieuw toestel, telefoon kwijt, authenticator overzetten, temporary access pass, tap, entra id, identiteitsverificatie, sessies intrekken, security, servicedesk, herstel]
wp: [B1-K2-W2, B1-K3-W1, B1-K3-W2]
related: [servicedesk-mfa-authenticator-push-komt-niet-aan, aanmelden-domeinverbinding-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn Verificatiemethoden voor Microsoft Entra MFA beheren | https://learn.microsoft.com/en-us/entra/identity/authentication/howto-mfa-userdevicesettings | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een gebruiker een nieuwe smartphone heeft of een telefoon kwijt of gestolen is en daardoor niet meer kan aanmelden met Microsoft Authenticator. Deze aanpak waarborgt zowel snelle hervatting van het werk als strenge beveiliging tegen accountovername (social engineering).

## Keuzematrix per scenario

| Scenario | Verplichte veiligheidsstap | Actie in Microsoft Entra ID |
| --- | --- | --- |
| Nieuw toestel, oud toestel werkt nog | Gebruiker voert zelf overstap uit | Geen reset nodig; toevoegen via `aka.ms/mysecurityinfo` |
| Nieuw toestel, oud toestel ingeleverd of defect | Volledige identiteitsverificatie | Oude methode verwijderen en TAP uitgeven of re-register MFA |
| Telefoon kwijt of gestolen | Identiteitsverificatie + incident melden | Direct sessies intrekken, toestel wissen/blokkeren, oude MFA wissen, TAP uitgeven |

## Stappenplan voor veilig herstel

1. **Verifieer de identiteit van de melder**: voer nooit een MFA-reset uit op basis van alleen een telefoongesprek of e-mail. Gebruik de afgesproken verificatiemethode van de organisatie, zoals een videogesprek met legitimatiebewijs of terugbellen via een bekend nummer van de leidinggevende.
2. **Trek actieve sessies in bij verlies of diefstal** en controleer de geregistreerde methoden in Microsoft Graph PowerShell:

```powershell change admin
Connect-MgGraph -Scopes "User.ReadWrite.All", "UserAuthenticationMethod.ReadWrite.All"
$upn = "k.visser@contoso.local"
Revoke-MgUserSignInSession -UserId $upn
Get-MgUserAuthenticationMicrosoftAuthenticatorMethod -UserId $upn |
    Select-Object Id, DisplayName
```

3. **Verwijder de oude Authenticator-registratie en maak een eenmalige Temporary Access Pass (TAP) aan** (geldig voor 60 minuten):

```powershell change admin
Remove-MgUserAuthenticationMicrosoftAuthenticatorMethod -UserId $upn -MicrosoftAuthenticatorAuthenticationMethodId "a1b2c3d4-e5f6-7890-abcd-1234567890ef"

$tapParams = @{
    startDateTime = (Get-Date).ToUniversalTime()
    lifetimeInMinutes = 60
    isUsableOnce = $true
}
New-MgUserAuthenticationTemporaryAccessPassMethod -UserId $upn -BodyParameter $tapParams |
    Select-Object TemporaryAccessPass, LifetimeInMinutes, IsUsableOnce
```

4. **Begeleid de gebruiker bij de nieuwe registratie**: laat de gebruiker met de TAP aanmelden op `https://aka.ms/mysecurityinfo`, kiezen voor **Aanmeldmethode toevoegen** -> **Microsoft Authenticator** en de QR-code scannen met het nieuwe toestel.

> [!VERIFIEER] Temporary Access Pass moet eerst zijn ingeschakeld onder Entra ID -> Beveiliging -> Verificatiemethoden. Voor standaardgebruikers is de rol Authentication Administrator voldoende; voor beheeraccounts is Privileged Authentication Administrator vereist.

## Voorbeeld

Medewerker `k.visser@contoso.local` meldt dat haar zakelijke telefoon is gestolen. Na verificatie via een videogesprek met haar teamleider voert de tweedelijns beheerder de sessie-intrekking en TAP-uitgifte uit:

```text output
Value : True

Id                                   DisplayName
--                                   -----------
a1b2c3d4-e5f6-7890-abcd-1234567890ef Samsung Galaxy S23

TemporaryAccessPass LifetimeInMinutes IsUsableOnce
------------------- ----------------- ------------
K7mP-9xQa                          60         True
```

De medewerker meldt aan via `https://aka.ms/mysecurityinfo`, koppelt haar nieuwe toestel en meldt direct terug dat Outlook en Teams weer werken.

## Veelvoorkomende fouten

- Een MFA-reset uitvoeren zonder sterke identiteitsverificatie, wat een veelgebruikte aanvalsroute is voor helpdesk-social-engineering.
- Bij een gestolen telefoon wel de MFA-methode verwijderen, maar vergeten om actieve refresh tokens in te trekken met `Revoke-MgUserSignInSession` en het toestel via Intune te wissen.
- Ervan uitgaan dat een iCloud- of Google-backup de zakelijke Microsoft Authenticator-koppeling automatisch werkend overzet; zakelijke accounts moeten altijd opnieuw worden geverifieerd.
- De uitgegeven Temporary Access Pass in platte tekst opslaan in het TOPdesk-ticket of een te lange geldigheidsduur (dagen in plaats van minuten) instellen.

## Controle achteraf

Controleer in Entra ID bij de gebruiker onder **Verificatiemethoden** dat het oude toestel verdwenen is en het nieuwe toestel actief staat. Laat de gebruiker een nieuwe aanmelding met pushgoedkeuring testen en registreer in het ticket op welke wijze de identiteit is geverifieerd (zonder de TAP-code op te slaan).

---
id: servicedesk-vpn-always-on-certificaat-diagnosepad
title: Always On VPN certificaatproblemen diagnosticeren op de servicedesk
category: servicedesk
subcategory: Netwerk & Remote Access
description: Gestructureerd diagnosepad om certificaatfouten bij Windows Always On VPN op de eerste en tweede lijn snel te isoleren en op te lossen.
kind: troubleshooting
platform: Windows 11 / Windows 10
difficulty: gemiddeld
tech: [Always On VPN, Windows PKI, PowerShell, IKEv2]
tags: [vpn, always on vpn, aovpn, certificaat, certificate, ikev2, rasclient, device tunnel, user tunnel, pki, servicedesk, troubleshooting]
wp: [B1-K2-W1, B1-K2-W2]
related: [geen-internet-diagnosepad, dns-werkt-niet-diagnosepad, aanmelden-domeinverbinding-diagnosepad, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn - Troubleshoot Always On VPN | https://learn.microsoft.com/en-us/windows-server/remote/remote-access/vpn/always-on-vpn/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer een thuiswerker meldt dat Always On VPN geen verbinding maakt of steeds opnieuw om authenticatie vraagt. In de praktijk ligt de oorzaak vaak bij een verlopen gebruikers- of apparaatcertificaat, een ontbrekende keten naar de interne CA of een onbereikbare CRL.

## Diagnosepad per symptoom

Begin altijd met vaststellen of de internetverbinding zelf werkt en controleer daarna of het om een User Tunnel of Device Tunnel gaat.

| Symptoom of foutcode | Waarschijnlijke oorzaak | Eerste controle | Actie op de servicedesk |
| :--- | :--- | :--- | :--- |
| Fout `13801` (IKE-verificatie mislukt) | Verlopen of ontbrekend clientcertificaat | Controleer `NotAfter` in persoonlijke store | Vernieuw certificaat via `certutil -pulse` |
| Fout `13806` (geen geldig certificaat) | Ontbrekende EKU Client Authentication (`1.3.6.1.5.5.7.3.2`) | Inspecteer `EnhancedKeyUsageList` | Controleer PKI-sjabloon en escaleer indien fout |
| Fout `809` of `789` | Firewall blokkeert UDP `500`/`4500` of servercertificaat ongeldig | Test op ander netwerk (bijv. 4G-hotspot) | Isoleren thuisrouter vs. VPN-gateway |
| Verbinding werkt op kantoor, niet thuis | CRL/OCSP-distributiepunt niet extern bereikbaar | Test certificaatketen met `certutil -verify` | Escaleer naar tweedelijns netwerkbeheer |

> [!VERIFIEER] De Always On VPN Device Tunnel vereist Windows 10/11 Enterprise of Education. Controleer per organisatie of zowel Device Tunnel als User Tunnel actief is voordat je `LocalMachine\My` als verplicht beschouwt.

## Diagnostische commando's

Controleer eerst de VPN-profielen, de aanwezige certificaten en de meest recente `RasClient`-gebeurtenissen.

```powershell safe
# 1. Bekijk status van User Tunnel en Device Tunnel profielen
Get-VpnConnection | Select-Object Name, ConnectionStatus, TunnelType, AuthenticationMethod
Get-VpnConnection -AllUserConnection | Select-Object Name, ConnectionStatus, TunnelType

# 2. Controleer geldige certificaten in gebruikers- en machinestore
Get-ChildItem Cert:\CurrentUser\My | Select-Object Subject, NotAfter, HasPrivateKey, Thumbprint
Get-ChildItem Cert:\LocalMachine\My | Select-Object Subject, NotAfter, HasPrivateKey, Thumbprint

# 3. Lees de laatste 5 RasClient-foutmeldingen uit het Application-logboek
Get-WinEvent -FilterHashtable @{LogName='Application'; ProviderName='RasClient'} -MaxEvents 5 |
    Select-Object TimeCreated, Id, Message
```

Als een certificaat bijna verlopen is of ontbreekt terwijl de laptop tijdelijk intern verbonden is, forceer je auto-enrollment.

```cmd change
certutil -pulse
```

## Voorbeeld

Een gebruiker op laptop `WKS-042.contoso.local` krijgt thuis geen verbinding met `VPN-GW01.contoso.local`. De logboeken tonen foutcode `13801` en het gebruikerscertificaat blijkt gisteren verlopen.

```text output
Name                 ConnectionStatus TunnelType AuthenticationMethod
----                 ---------------- ---------- --------------------
Contoso-User-VPN     Disconnected     Ikev2      {Eap}

Subject                              NotAfter            HasPrivateKey Thumbprint
-------                              --------            ------------- ----------
CN=s.bakker@contoso.local            01-12-2026 09:14:22          True 4A9F2C10B8...

TimeCreated         Id    Message
-----------         --    -------
02-12-2026 08:42:11 20227 CoId={81F3...}: The user CONTOSO\sbakker dialed a connection
                          named Contoso-User-VPN which has failed. The error code
                          returned on failure is 13801.
```

## Veelvoorkomende fouten

- Alleen kijken in `Cert:\CurrentUser\My` terwijl de melding gaat over het niet bereiken van het domein voor aanmelden (Device Tunnel gebruikt `Cert:\LocalMachine\My`).
- De systeemtijd van de laptop niet controleren; een klokafwijking van meer dan vijf minuten laat IKEv2 en certificaatvalidatie falen.
- Het VPN-profiel handmatig verwijderen zonder te controleren of Intune of GPO het profiel automatisch terugzet.
- Vergeten te testen via een mobiele hotspot, waardoor een geblokkeerde UDP-poort op de thuisrouter onopgemerkt blijft.

## Controle achteraf

Verifieer na herstel dat de tunnel verbonden is en dat interne bronnen via DNS bereikbaar zijn.

```powershell safe
Get-VpnConnection | Select-Object Name, ConnectionStatus
Test-NetConnection -ComputerName 10.20.10.5 -Port 445
```
---
id: servicedesk-wachtwoordmanager-gebruiker-begeleiden-uitrol
title: Gebruikers begeleiden bij de uitrol van een wachtwoordmanager
category: servicedesk
subcategory: Security & Gebruikersbeheer
description: Praktische werkwijze voor de servicedesk om eindgebruikers veilig en drempelvrij te onboarden op een zakelijke wachtwoordmanager.
kind: procedure
platform: Windows / macOS / iOS / Android
difficulty: beginner
tech: [Wachtwoordmanager, MFA, Browserextensies, SSO]
tags: [wachtwoordmanager, password manager, uitrol, onboarding, kluis, hoofdwachtwoord, mfa, browserextensie, gebruikersbegeleiding, autofill, security, servicedesk]
wp: [B1-K2-W2, P2-K2-W1]
related: [kennisartikel-schrijven-kb, topdesk-meldingen-registreren-eerste-tweedelijn, aanmelden-domeinverbinding-diagnosepad, email-outlook-problemen-diagnosepad]
status: practice
errorcodes: []
source: NCSC - Richtlijnen wachtwoordbeleid en wachtwoordmanagers | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure bij het begeleiden van medewerkers tijdens de invoering van een zakelijke wachtwoordmanager (zoals Bitwarden, 1Password of Keeper). Een goede begeleiding voorkomt dat gebruikers terugvallen op wachtwoorden in de browser, notitieboekjes of hergebruikte wachtwoorden.

## Begeleidingsfasen en controlepunten

Werk de onboarding stap voor stap af zodat zowel beveiliging als gebruiksgemak direct goed staan ingesteld.

| Fase | Actie met de gebruiker | Controlepunt servicedesk | Risico bij overslaan |
| :--- | :--- | :--- | :--- |
| 1. Activatie | Uitnodigingsmail openen en account koppelen | Zakelijk e-mailadres en juiste tenant gekozen | Gebruiker maakt los priveaccount aan |
| 2. Kluistoegang | Sterke wachtwoordzin of SSO instellen + MFA | Tweede factor gekoppeld en herstelmethode vastgelegd | Definitief buitensluiten uit de kluis |
| 3. Browserinstelling | Extensie pinnen en browser-opslag uitzetten | Ingebouwde wachtwoordopslag in Edge/Chrome staat uit | Conflicterende pop-ups en onveilige opslag |
| 4. Migratie | Eerste drie werkaccounts opslaan en testen | Automatisch invullen werkt op portal en webmail | Gebruiker stopt met gebruik door frustratie |
| 5. Afronding | Uitleg wachtwoordgenerator en delen via kluis | Gebruiker weet hoe een sterk wachtwoord wordt aangemaakt | Wachtwoorden worden nog via chat gedeeld |

> [!VERIFIEER] De manier van accountherstel (bijvoorbeeld via Enterprise Account Recovery, SSO met Entra ID of een Emergency Kit) verschilt per leverancier en licentievorm. Controleer vooraf het geldende bedrijfsbeleid.

## Begeleidingsscript voor de servicedesk

Gebruik onderstaande checklist tijdens een teamsessie, telefoongesprek of vloerondersteuning.

```text safe
CHECKLIST ONBOARDING WACHTWOORDMANAGER
1. Verifieer identiteit van de medewerker en stuur zo nodig de uitnodiging opnieuw.
2. Laat de medewerker ZELF de wachtwoordzin intypen (4+ losse woorden, minimaal 16 tekens).
   - Kijk weg of pauzeer schermdeling tijdens het typen van het hoofdwachtwoord.
3. Stel MFA in via de zakelijke authenticator-app op de werktelefoon.
4. Installeer of controleer de browserextensie in Edge en/of Chrome en pin deze vast.
5. Schakel ingebouwde wachtwoordopslag uit:
   - Edge: Instellingen > Profielen > Wachtwoorden > "Aanbieden om wachtwoorden op te slaan" UIT.
   - Chrome: Instellingen > Automatisch invullen en wachtwoorden > Aanbieden UIT.
6. Test live het inloggen op een zakelijke applicatie via autofill.
7. Spreek af binnen 5 werkdagen oude wachtwoorden uit de browser te verwijderen na import.
```

## Voorbeeld

Hieronder staat een voorbeelduitwerking van een afgeronde begeleidingsregistratie in TOPdesk na een uitrolsessie op de afdeling Financiën.

```text output
Meldingnummer : M2612-0148
Gebruiker     : j.devries@contoso.local (Werkplek: LT-118)
Onderwerp     : Begeleiding activatie zakelijke wachtwoordmanager
Uitgevoerd    :
- Uitnodiging geactiveerd met Entra ID SSO en MFA in Authenticator.
- Browserextensie vastgezet in Microsoft Edge (versie 131).
- Ingebouwde wachtwoordopslag van Edge uitgeschakeld.
- 3 zakelijke logins getest (AFAS, TOPdesk, webmail): autofill werkt.
- Gebruiker geinstrueerd om gedeelde mailbox-credentials via teamkluis te gebruiken.
Status        : Opgelost (Eerste lijn)
```

## Veelvoorkomende fouten

- Het hoofdwachtwoord of de herstelcode laten dicteren of opslaan in een TOPdesk-melding; een servicedeskmedewerker mag nooit kennis hebben van het hoofdwachtwoord.
- De ingebouwde wachtwoordbeheerder van Edge of Chrome aan laten staan, waardoor twee pop-ups over elkaar heen verschijnen.
- Alle oude browserwachtwoorden direct verwijderen voordat de gebruiker gecontroleerd heeft of de import compleet is.
- Prive-accounts laten mengen met zakelijke gedeelde kluizen, wat bij uitdiensttreding problemen geeft.

## Controle achteraf

Loop samen met de gebruiker onderstaande eindcontrole door voordat je de melding sluit.

```text safe
EINDCONTROLE
[x] Gebruiker kan de kluis vergrendelen en opnieuw ontgrendelen.
[x] Browserextensie is zichtbaar in de werkbalk en vult een testlogin automatisch in.
[x] Ingebouwde browser-wachtwoordopslag vraagt niet meer om opslaan.
[x] Gebruiker weet waar de handleiding op het intranet staat.
```
---
id: servicedesk-beeldscherm-flikkert-kabel-dock-refresh-rate
title: Flikkerend beeldscherm oplossen via kabel, dock en refresh rate
category: servicedesk
subcategory: Hardware & Werkplek
description: Systematische storingsanalyse voor knipperende of uitvallende monitoren door defecte kabels, dockingstations, verkeerde verversingssnelheid of drivers.
kind: troubleshooting
platform: Windows 11 / Windows 10
difficulty: beginner
tech: [DisplayPort, HDMI, USB-C Dock, WDDM Graphics Driver]
tags: [beeldscherm, monitor, flikkert, flickering, knippert, kabel, dockingstation, dock, usb-c, displayport, hdmi, refresh rate, verversingssnelheid, hardware]
wp: [B1-K2-W1, B1-K2-W2]
related: [servicedesk-toetsenbord-numlock-fn-lock-laptop-hulp, oplossing-documenteren-escaleren, topdesk-meldingen-registreren-eerste-tweedelijn, kennisartikel-schrijven-kb]
status: practice
errorcodes: []
source: Microsoft Support - Troubleshoot screen flickering in Windows | https://support.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer een gebruiker klaagt over een flikkerend scherm, korte zwarte uitvalmomenten (blackouts) of ruisende horizontale lijnen. Door fysieke verbindingen, dock-bandbreedte en grafische instellingen in vaste volgorde te testen voorkom je onnodige hardwarevervanging.

## Isolatiematrix voor flikkerend beeld

Bepaal eerst of het flikkeren optreedt op alle schermen, alleen op een extern scherm of uitsluitend in een specifieke applicatie.

| Symptoom | Waarschijnlijke oorzaak | Snelle isolatietest | Oplossing |
| :--- | :--- | :--- | :--- |
| Alleen extern scherm valt steeds 1-2 sec weg | Losse kabel, goedkope adapter of te weinig USB-C bandbreedte | Sluit monitor direct op laptop aan zonder dock | Vervang kabel of verlaag resolutie/Hz via dock |
| Beeld trilt zichtbaar bij tekst en scrollen | Verkeerde refresh rate (bijv. `29 Hz` of `30 Hz` i.p.v. `60 Hz`) | Controleer geavanceerde beeldscherminstellingen | Stel refresh rate in op `60 Hz` |
| Alleen 1 applicatie flikkert, Taakbeheer niet | Hardwareversnelling of foutieve GPU-driver | Open Taakbeheer (`Ctrl+Shift+Esc`) en kijk of dit meeflikkert | Werk GPU-driver bij of zet hardwareversnelling uit |
| Laptopscherm en extern scherm flikkeren beide | Verouderde graphics driver of defecte GPU | Herstart grafische driver met `Win+Ctrl+Shift+B` | Installeer gecertificeerde driver via leverancier |

> [!VERIFIEER] De maximale combinatie van resolutie en verversingssnelheid over USB-C hangt af van DisplayPort Alt Mode (`HBR2` vs. `HBR3`), DSC-ondersteuning en de firmwareversie van het dockingstation. Raadpleeg de specificaties van het dock-model.

## Diagnostische commando's op de werkplek

Controleer op afstand of lokaal de huidige resolutie, verversingssnelheid, driverdatum en monitorstatus met PowerShell.

```powershell safe
# 1. Bekijk grafische adapter, driverversie en huidige refresh rate
Get-CimInstance Win32_VideoController |
    Select-Object Name, Status, DriverVersion, CurrentHorizontalResolution, CurrentVerticalResolution, CurrentRefreshRate

# 2. Controleer gedetecteerde monitoren en eventuele foutstatussen
Get-PnpDevice -Class Monitor | Select-Object Status, FriendlyName, InstanceId

# 3. Controleer recente display-driver resets (Event ID 4101)
Get-WinEvent -FilterHashtable @{LogName='System'; Id=4101} -MaxEvents 5 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, ProviderName, Message
```

Laat de gebruiker bij een vastgelopen beeldschermstuurprogramma de grafische stack opnieuw laden zonder herstart: druk tegelijk op `Win + Ctrl + Shift + B` (het scherm knippert eenmaal en geeft een korte pieptoon).

## Voorbeeld

Op werkplek `WKS-204` knipperen twee externe 4K-schermen via een USB-C dockingstation. De uitlezing laat zien dat de refresh rate is teruggevallen naar `29 Hz` met een oude driver.

```text output
Name                        : Intel(R) Iris(R) Xe Graphics
Status                      : OK
DriverVersion               : 30.0.101.1340
CurrentHorizontalResolution : 3840
CurrentVerticalResolution   : 2160
CurrentRefreshRate          : 29

Status FriendlyName                InstanceId
------ ------------                ----------
OK     Dell U2723QE (DisplayPort)  DISPLAY\DELA1D2\5&21A8C31&0&UID4352
OK     Dell U2723QE (HDMI)         DISPLAY\DELA1D2\5&21A8C31&0&UID4353
```

Na het vervangen van een passieve HDMI-naar-DisplayPort-adapter door een gecertificeerde DisplayPort 1.4-kabel, het updaten van de dock-firmware en het instellen op `60 Hz` bleef het beeld stabiel.

## Veelvoorkomende fouten

- Direct een nieuwe monitor bestellen zonder eerst de kabel en het dockingstation uit te sluiten.
- De verkeerde voedingsadapter (te laag wattage, bijvoorbeeld 65W in plaats van 130W) op het dockingstation aansluiten, waardoor poorten instabiel worden.
- Passieve koppelstukken stapelen (zoals USB-C naar HDMI en daarna HDMI naar DisplayPort), wat signaalverlies geeft.
- Vergeten om Taakbeheer te openen om direct onderscheid te maken tussen een applicatiefout en een driver- of hardwareprobleem.

## Controle achteraf

Controleer na het wisselen van kabel, instelling of driver of de juiste verversingssnelheid actief blijft na een korte slaapstand of heraansluiting van het dock.

```powershell safe
Get-CimInstance Win32_VideoController |
    Select-Object Name, Status, CurrentHorizontalResolution, CurrentVerticalResolution, CurrentRefreshRate
```
---
id: servicedesk-toetsenbord-numlock-fn-lock-laptop-hulp
title: Toetsenbordproblemen met NumLock, Fn-lock en indeling op laptops oplossen
category: servicedesk
subcategory: Hardware & Werkplek
description: Snelle hulpkaart voor de servicedesk bij veelvoorkomende laptoptoetsenbordklachten zoals ontbrekende cijfers, omgedraaide F-toetsen en verkeerde leestekens.
kind: troubleshooting
platform: Windows 11 / Windows 10
difficulty: beginner
tech: [Windows Toetsenbordindeling, HID Keyboard, BIOS/UEFI, Fn-Lock]
tags: [toetsenbord, keyboard, numlock, fn-lock, functietoetsen, laptop, qwerty, vs-internationaal, invoertaal, leestekens, hid, servicedesk]
wp: [B1-K2-W1, B1-K2-W2]
related: [servicedesk-beeldscherm-flikkert-kabel-dock-refresh-rate, topdesk-meldingen-registreren-eerste-tweedelijn, kennisartikel-schrijven-kb, oplossing-documenteren-escaleren]
status: general
errorcodes: []
source: Microsoft Support - Manage input and display language settings in Windows | https://support.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit artikel wanneer een gebruiker meldt dat toetsen op de laptop vreemde tekens typen, dat het numerieke blok alleen als pijltjes werkt of dat de functietoetsen (`F1` t/m `F12`) opeens volume of helderheid aanpassen in plaats van applicatiesneltoetsen.

## Sneldiagnose per klacht

De meeste toetsenbordmeldingen op laptops zijn geen hardwaredefecten, maar per ongeluk geactiveerde schakeltoetsen of een gewijzigde toetsenbordindeling.

| Klacht van de gebruiker | Meest voorkomende oorzaak | Directe test of sneltoets | Structurele oplossing |
| :--- | :--- | :--- | :--- |
| Numeriek blok typt geen cijfers | NumLock staat uit | Druk eenmaal op `NumLock` (of `Fn + NumLock`) | Controleer `InitialKeyboardIndicators` in register |
| `F2`/`F5` wijzigt helderheid i.p.v. hernoemen/vernieuwen | Fn-Lock of Action Keys staat verkeerd | Probeer `Fn + Esc` (let op LED op `Esc`) | Pas `Action Keys Mode` / `Fn Lock` aan in UEFI |
| Aanhalingstekens of `@` zitten op verkeerde plek | Indeling gewijzigd naar `Nederlands` i.p.v. `VS-Internationaal` | Druk op `Win + Spatie` om indeling te wisselen | Verwijder overbodige toetsenbordindelingen |
| Alleen een paar letters doen niets, extern bord werkt wel | Fysiek defect laptoptoetsenbord of vuil onder toets | Test in Kladblok en met extern USB-toetsenbord | Plan hardware-reparatie of vervangend apparaat |

> [!VERIFIEER] De exacte sneltoets voor Fn-Lock verschilt per fabrikant en laptopserie (vaak `Fn + Esc` bij Dell en Lenovo, of `Fn + Shift` / BIOS-instelling `Action Keys Mode` bij HP). Controleer het symbool met een slotje op het toetsenbord.

## Controle via PowerShell

Controleer op afstand de ingestelde toetsenbordindelingen, de status van het HID-toetsenbord en de NumLock-opstartwaarde.

```powershell safe
# 1. Bekijk geconfigureerde invoertalen en toetsenbordindelingen
Get-WinUserLanguageList | Select-Object LanguageTag, InputMethodTips

# 2. Controleer status van interne en externe toetsenborden
Get-PnpDevice -Class Keyboard | Select-Object Status, FriendlyName, InstanceId

# 3. Controleer NumLock-instelling bij aanmelden (2 = NumLock aan, 0 = uit)
Get-ItemProperty -Path 'HKCU:\Control Panel\Keyboard' -Name InitialKeyboardIndicators |
    Select-Object InitialKeyboardIndicators
```

Indien gewenst kun je voor het huidige gebruikersprofiel NumLock standaard inschakelen bij aanmelden.

```powershell change
Set-ItemProperty -Path 'HKCU:\Control Panel\Keyboard' -Name InitialKeyboardIndicators -Value '2'
```

## Voorbeeld

Een medewerker op `LT-087` belt omdat het apenstaartje en vraagteken niet meer kloppen na een Windows-update en omdat NumLock steeds uitstaat. De uitlezing toont een toegevoegde Nederlandse indeling (`0413:00000413`) naast VS-Internationaal (`0409:00020409`).

```text output
LanguageTag InputMethodTips
----------- ---------------
nl-NL       {0413:00020409, 0413:00000413}

Status FriendlyName                       InstanceId
------ ------------                       ----------
OK     Standard PS/2 Keyboard             ACPI\PNP0303\4&19B4C2A&0
OK     HID Keyboard Device                USB\VID_046D&PID_C52B\6&1A2F8B

InitialKeyboardIndicators
-------------------------
0
```

Na het verwijderen van de indeling `Nederlands` (alleen `VS-Internationaal` behouden) en het zetten van `InitialKeyboardIndicators` op `2` waren beide problemen direct opgelost.

## Veelvoorkomende fouten

- Per ongeluk `Ctrl + Shift` of `Win + Spatie` laten indrukken zonder de extra indeling te verwijderen, waardoor het probleem na een uur terugkeert.
- Verwarren van de weergavetaal (`nl-NL`) met de fysieke toetsenbordindeling (`VS-Internationaal` is standaard in Nederland).
- Filtertoetsen (Filter Keys) over het hoofd zien wanneer toetsen alleen reageren als je ze een volle seconde ingedrukt houdt.
- Geen test uitvoeren met een extern USB-toetsenbord voordat een laptop voor reparatie wordt aangemeld.

## Controle achteraf

Laat de gebruiker in Kladblok een korte testregel typen met cijfers via het numpad, speciale tekens (`@`, `/`, `"`, `?`) en functietoets `F5` in de browser.

```powershell safe
Get-WinUserLanguageList | Select-Object LanguageTag, InputMethodTips
```
---
id: servicedesk-stille-installatie-softwarecenter-company-portal
title: Stille software-installaties via Software Center en Company Portal ondersteunen
category: servicedesk
subcategory: Softwarebeheer & Distributie
description: Praktische handleiding voor de servicedesk om mislukte of vastgelopen stille app-installaties in MECM Software Center en Intune Company Portal te analyseren.
kind: troubleshooting
platform: Windows 11 / Windows 10
difficulty: gemiddeld
tech: [MECM Software Center, Microsoft Intune, Company Portal, PowerShell]
tags: [software center, company portal, bedrijfsportal, intune, mecm, sccm, stille installatie, silent install, appenforce, imelog, applicatiebeheer, servicedesk]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [servicedesk-vpn-always-on-certificaat-diagnosepad, aanmelden-domeinverbinding-diagnosepad, oplossing-documenteren-escaleren, topdesk-sla-statussen-doorlooptijd-bewaken]
status: practice
errorcodes: []
source: Microsoft Learn - Troubleshoot app installation issues in Intune | https://learn.microsoft.com/en-us/troubleshoot/mem/intune/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit artikel wanneer een gebruiker software aanvraagt via Software Center (MECM) of Company Portal (Intune) en de stille installatie op `Mislukt`, `Wachten op installatie` of `Bezig met downloaden` blijft hangen. Je leert welke service en logbestanden je controleert voordat je escaleert naar werkplekbeheer.

## Vergelijking Software Center en Company Portal

Controleer eerst via welk platform de applicatie wordt aangeboden; in hybride omgevingen (co-management) kunnen beide aanwezig zijn.

| Onderdeel | MECM Software Center | Microsoft Intune Company Portal |
| :--- | :--- | :--- |
| Windows-service | `CcmExec` (SMS Agent Host) | `IntuneManagementExtension` |
| Belangrijkste installatielog | `C:\Windows\CCM\Logs\AppEnforce.log` | `C:\ProgramData\Microsoft\IntuneManagementExtension\Logs\IntuneManagementExtension.log` |
| Veelvoorkomende exitcode `1618` | Andere MSI-installatie is al actief | Andere MSI-installatie is al actief |
| Veelvoorkomende exitcode `3010` | Installatie geslaagd, herstart vereist | Installatie geslaagd, herstart vereist |
| Snelle actie servicedesk | Machine Policy & App Evaluation draaien | Sync starten of IME-service herstarten |

> [!VERIFIEER] In omgevingen met co-management bepaalt de ingestelde workload-slider of Client Apps via MECM of Intune worden uitgerold. Controleer in Intune of ConfigMgr welk platform leidend is voordat je een pakket opnieuw toewijst.

## Controle van services en logbestanden

Controleer eerst of de benodigde beheerservices draaien, of er voldoende vrije schijfruimte is op `C:` en wat de laatste foutregels in het logboek melden.

```powershell safe
# 1. Controleer status van Intune- en MECM-services
Get-Service -Name IntuneManagementExtension, CcmExec -ErrorAction SilentlyContinue |
    Select-Object Name, Status, StartType

# 2. Controleer vrije schijfruimte op C: (minimaal enkele GB nodig voor uitpakken)
Get-PSDrive -Name C | Select-Object Name, @{N='FreeGB';E={[math]::Round($_.Free/1GB,2)}}

# 3. Lees de laatste 20 regels met foutmeldingen uit het Intune-logboek
Select-String -Path 'C:\ProgramData\Microsoft\IntuneManagementExtension\Logs\IntuneManagementExtension.log' `
    -Pattern 'error|failed|exit code' | Select-Object -Last 10
```

Blijft een goedgekeurde installatie hangen zonder activiteit, herstart dan de Intune Management Extension om een nieuwe check-in te forceren.

```powershell change admin
Restart-Service -Name IntuneManagementExtension
```

## Voorbeeld

Op werkplek `WKS-109.contoso.local` mislukt de stille installatie van Adobe Acrobat Reader via Company Portal. Uit het IME-logboek blijkt dat exitcode `1618` terugkomt omdat Windows Update tegelijk een MSI-pakket verwerkte.

```text output
Name                      Status  StartType
----                      ------  ---------
IntuneManagementExtension Running Automatic

Name FreeGB
---- ------
C     64.18

IntuneManagementExtension.log:4182:[Win32App] Installation is done, collecting result
IntuneManagementExtension.log:4183:[Win32App] SetEnforcementState: ExitCode = 1618
IntuneManagementExtension.log:4184:[Win32App] App installation failed, will retry after backoff
```

Na het afwachten van de lopende MSI-taak en een herstart van `IntuneManagementExtension` voltooide de installatie met `ExitCode = 0`.

## Veelvoorkomende fouten

- Een applicatie handmatig met een losse `.exe` installeren zonder dit te documenteren, waardoor Company Portal of Software Center blijft proberen het pakket te overschrijven.
- Vergeten de openstaande doelapplicatie (zoals Chrome, Teams of Outlook) af te sluiten bij een update, wat leidt tot bestandsvergrendeling of exitcode `1603`.
- Escaleertickets aanmaken zonder de exacte exitcode en relevante regels uit `AppEnforce.log` of `IntuneManagementExtension.log` mee te sturen.
- Een verplichte herstart (exitcode `3010`) negeren, waardoor het detectiescript de app nog als niet-geinstalleerd meldt.

## Controle achteraf

Controleer na het opnieuw uitvoeren van de installatie of de applicatie geregistreerd staat in Windows en of de status in Company Portal of Software Center op `Geinstalleerd` staat.

```powershell safe
Get-ItemProperty 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*',
                 'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*' |
    Where-Object { $_.DisplayName -like '*Acrobat*' } |
    Select-Object DisplayName, DisplayVersion, InstallDate
```

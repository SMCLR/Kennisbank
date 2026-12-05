---
id: incident-intake-registratie-formulier
title: Incident-intake: wat je bij de eerste melding vastlegt
category: security
subcategory: Detectie en respons
description: Een vaste intakelijst voor de eerste melding van een mogelijk security-incident, zodat triage, escalatie en latere review op feiten kunnen steunen.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Incident response, Servicedesk]
tags: [incident intake, melding, triage, security incident, registratie, eerste melding, incidentformulier, incident intake form, ticket, meldkamer, servicedesk]
wp: [P2-K2-W2]
related: [incidentrespons-fasen, privacyincident-eerste-triage-escalatie, incident-ernstniveaus-prioriteitsmatrix, incident-timeline-sjabloon]
status: general
source: NIST SP 800-61 (Computer Security Incident Handling Guide) | https://csrc.nist.gov/ | unverified | niet live gecontroleerd
---

## Doel

Bij de eerste melding is informatie vluchtig: de melder vergeet details, logs rouleren, systemen worden herstart. Een vaste intakelijst zorgt dat je in een paar minuten genoeg vastlegt om te kunnen triëren en door te zetten.

## Wanneer gebruik je dit?

- Een gebruiker meldt iets verdachts (mail, pop-up, vreemd gedrag, versleutelde bestanden).
- Een monitoringalarm of EDR-melding wijst op mogelijke compromittering.
- Een externe partij (leverancier, klant, politie) meldt een probleem bij jullie omgeving.

## Procedure

1. Open een ticket of incidentdossier en geef het een uniek nummer.
2. Leg de feiten vast met onderstaand sjabloon. Noteer wat je weet en wat je niet weet; gok niet.
3. Geef instructies aan de melder (zie waarschuwing) en bepaal met de ernstmatrix de prioriteit.
4. Zet het incident door naar de incidentcoördinator of het securityteam wanneer een van de escalatiecriteria geldt.

```text safe
INCIDENT-INTAKE
Ticketnummer:
Gemeld door (naam, contact):          Tijdstip melding (datum, tijd, tijdzone):
Tijdstip eerste waarneming:           Hoe ontdekt (gebruiker, alarm, extern):
Betrokken systemen (hostnaam, IP):    Betrokken accounts:
Wat is waargenomen (letterlijk):
Wat is al gedaan door de melder:
Zijn persoonsgegevens betrokken?  ja / nee / onbekend
Bedrijfskritische dienst geraakt? ja / nee / onbekend
Eerste ernstinschatting:              Toegewezen aan:
```

## Voorbeeld

```text output
Ticketnummer: INC-2026-0412
Gemeld door: M. de Vries (Financien), 0612345678
Tijdstip melding: 2026-03-02 09:14 CET   Eerste waarneming: 2026-03-02 09:05 CET
Hoe ontdekt: gebruiker opende bijlage in mail "Factuur 8841"
Betrokken systemen: LAPTOP-FIN-07 (192.168.20.37)   Accounts: m.devries
Waargenomen: Excel vroeg om macro's in te schakelen, daarna traag systeem
Al gedaan: niets gesloten, laptop staat nog aan op het bedrijfsnetwerk
Persoonsgegevens betrokken: onbekend   Kritische dienst geraakt: nee
Ernstinschatting: middel (mogelijk malware)   Toegewezen aan: security-team
```

## Veelvoorkomende fouten

- Tijdstippen zonder tijdzone noteren; later klopt de tijdlijn niet meer met de logs.
- De melder laten herstarten of "opruimen" voordat het systeem is beoordeeld.
- Alleen de conclusie noteren ("virus") in plaats van de waarneming.

## Controle achteraf

1. Alle velden zijn ingevuld of expliciet als "onbekend" gemarkeerd.
2. Het incident heeft een eigenaar en een prioriteit.
3. Het ticket is gekoppeld aan latere logs, bewijs en de tijdlijn.

> [!WAARSCHUWING] Laat de melder bij een vermoeden van malware of ransomware het systeem niet uitzetten en geen bestanden verwijderen. Volg de interne instructie, en haal bij twijfel alleen de netwerkkabel eruit of schakel wifi uit zodra het securityteam dat opdraagt.

---
id: incident-ernstniveaus-prioriteitsmatrix
title: Ernstniveaus en prioriteit van security-incidenten bepalen
category: security
subcategory: Detectie en respons
description: Hoe je een security-incident een ernstniveau geeft op basis van impact en urgentie, met een voorbeeldmatrix en bijbehorende reactietijden.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Incident response]
tags: [severity, ernstniveau, prioriteit, impact urgentie, incident classificatie, sla, escalatie, P1, P2, prioriteitsmatrix, incident severity matrix]
wp: [P2-K2-W2]
related: [incidentrespons-fasen, incident-intake-registratie-formulier, incident-communicatieplan-sjabloon, privacyincident-eerste-triage-escalatie]
status: general
source: NIST SP 800-61 (Computer Security Incident Handling Guide) | https://csrc.nist.gov/ | unverified | niet live gecontroleerd
---

## Doel

Niet elk alarm vraagt dezelfde reactie. Met een vaste matrix bepaal je consistent hoe snel iemand reageert, wie wordt gewaarschuwd en wie beslist. De waarden hieronder zijn een voorbeeld; stem ze af op je eigen organisatie en afspraken.

## Wanneer gebruik je dit?

- Direct na de intake, om de eerste prioriteit te bepalen.
- Opnieuw wanneer nieuwe feiten de impact veranderen (bijvoorbeeld: meer systemen geraakt).

## Methode

Bepaal twee dingen: de **impact** (wat is geraakt: vertrouwelijkheid, integriteit, beschikbaarheid, aantal gebruikers, persoonsgegevens) en de **urgentie** (loopt de aanval nog, groeit de schade, is er een deadline). Combineer ze.

| Ernst | Voorbeeld | Eerste reactie (voorbeeld) | Wie wordt geinformeerd |
| --- | --- | --- | --- |
| Kritiek | Actieve ransomware, bevestigd datalek met persoonsgegevens, domeinbeheerder gecompromitteerd | Binnen 15 minuten, 24x7 | Directie, CISO/FG, incidentcoordinator |
| Hoog | Eén server gecompromitteerd, malware op meerdere clients | Binnen 1 uur | Teamlead security, systeemeigenaar |
| Middel | Eén client met malware, geslaagde phishing zonder verdere activiteit | Dezelfde werkdag | Securityteam, servicedesk |
| Laag | Geblokkeerde aanval, melding zonder bevestigde impact | Binnen 3 werkdagen | Registratie, periodieke rapportage |

## Escalatiecriteria (voorbeeld)

- Persoonsgegevens mogelijk betrokken: informeer direct de functionaris gegevensbescherming (FG) of privacyverantwoordelijke.
- Beheerdersaccount, domeincontroller of back-upomgeving betrokken: minimaal niveau hoog.
- Bedrijfskritische dienst onbeschikbaar: minimaal niveau hoog.

## Veelvoorkomende fouten

- De ernst eenmalig vaststellen en nooit meer herzien.
- De ernst koppelen aan hoe luid de melder is in plaats van aan impact.
- Geen vaste reactietijden, waardoor "kritiek" alles betekent.

## Controle achteraf

1. Het ticket noemt impact, urgentie en het gekozen niveau met een korte motivering.
2. Het niveau is herzien bij elke grote nieuwe bevinding.
3. Na afloop is gecontroleerd of het niveau achteraf klopte (input voor de review).

> [!INFO] Gebruik je ITIL-prioriteiten (P1 t/m P4) voor gewone incidenten, houd security-ernst dan wel apart zichtbaar: een lage servicedesk-prioriteit kan toch een hoog securityrisico zijn.

---
id: incident-communicatieplan-sjabloon
title: Communicatieplan voor een security-incident
category: security
subcategory: Detectie en respons
description: Wie je wanneer informeert tijdens een incident, met een rollen- en berichtensjabloon voor intern, management, gebruikers en externe partijen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Incident response]
tags: [communicatie, incident communicatie, communicatieplan, statusupdate, crisiscommunicatie, stakeholders, woordvoerder, need to know, incident communication plan]
wp: [P2-K2-W2]
related: [incidentrespons-fasen, incident-ernstniveaus-prioriteitsmatrix, datalek-melden-ap-72-uur-procedure, incidentrespons-tabletop-oefening]
status: general
source: NIST SP 800-61 (Computer Security Incident Handling Guide) | https://csrc.nist.gov/ | unverified | niet live gecontroleerd
---

## Doel

Tijdens een incident ontstaan fouten vaak door slechte communicatie: tegenstrijdige berichten, geruchten, of gevoelige details in een open kanaal. Een afgesproken plan voorkomt dat.

## Wanneer gebruik je dit?

- Bij elk incident met niveau hoog of kritiek.
- Als voorbereiding: leg het plan vast voordat er iets gebeurt en oefen het in een tabletop-oefening.

## Rollen

| Rol | Taak |
| --- | --- |
| Incidentcoordinator | Leidt de respons, bewaakt de tijdlijn, geeft vrijgave van berichten |
| Technisch lead | Onderzoek en herstel, levert feiten aan de coordinator |
| Communicatie-/woordvoerder | Enige persoon die extern spreekt; stemt tekst af met coordinator |
| Management/directie | Neemt besluiten over impact op de bedrijfsvoering |
| FG / privacyverantwoordelijke | Beoordeelt meldplicht bij persoonsgegevens |
| Juridisch/verzekeraar | Adviseert bij claims, contracten en meldingen |

## Sjabloon statusupdate

```text safe
STATUSUPDATE incident <nummer>  -  <datum, tijd, tijdzone>
Status: onderzoek / indammen / herstel / afgerond
Wat weten we (feiten):
Wat weten we niet (nog):
Impact op gebruikers/diensten:
Wat is gedaan sinds vorige update:
Volgende stappen en verwachte tijd:
Wat vragen we van de ontvangers:
Volgende update om:
```

## Afspraken

1. Gebruik een apart kanaal voor de incidentcoordinatie. Is e-mail of chat mogelijk gecompromitteerd, gebruik dan een vooraf afgesproken alternatief (bijvoorbeeld telefoon).
2. Verspreid details op need-to-know-basis; feiten gescheiden van aannames.
3. Stel een vast updateritme vast (bijvoorbeeld elk uur bij kritiek) en houd je eraan, ook als er niets nieuws is.
4. Alleen de woordvoerder communiceert extern; medewerkers verwijzen door.

## Veelvoorkomende fouten

- Speculeren over oorzaak of dader in een bericht.
- Geen contactlijst buiten het mogelijk geraakte systeem (de lijst staat in de e-mail die je niet meer kunt lezen).
- Te laat contact met de FG, waardoor termijnen in gevaar komen.

## Controle achteraf

1. Alle berichten staan in het incidentdossier met tijdstip.
2. De contactlijst is gecontroleerd en ook offline beschikbaar.
3. Het plan is verbeterd op basis van de review.

> [!LET OP] Neem geen wachtwoorden, volledige logfragmenten met persoonsgegevens of kwetsbaarheidsdetails op in berichten naar brede groepen.

---
id: windows-persistentie-controleren-taken-services-runkeys
title: Windows-persistentie controleren: taken, services en Run-sleutels
category: security
subcategory: Detectie en respons
description: Met PowerShell op een Windows-systeem controleren welke geplande taken, services en autostart-registerplekken niet-standaard zijn, bij een onderzoek op een eigen of toegestaan systeem.
kind: procedure
platform: Windows 10/11, Windows Server
difficulty: gemiddeld
tech: [Windows, PowerShell]
tags: [persistentie, persistence, autostart, scheduled task, geplande taken, services, run key, registry run, startup, triage, Get-ScheduledTask, Get-CimInstance, win32_service, autoruns, incident onderzoek]
wp: [P2-K2-W2]
related: [verdachte-processen-netwerkverbindingen, geplande-taak-powershell, bewijs-veiligstellen-forensisch, windows-event-7045-4698-nieuwe-service-taak]
rights: Lezen kan met standaardrechten; sommige taakdetails vereisen een verhoogde prompt
status: practice
source: Microsoft Learn - PowerShell documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd
---

## Doel

Een aanvaller wil na een herstart weer binnenkomen. Dat doet hij vaak via een geplande taak, een service of een autostart-vermelding in het register. Dit artikel laat zien hoe je die plekken leest. Gebruik het alleen op systemen waar je toestemming voor hebt.

## Wanneer gebruik je dit?

- Tijdens de triage van een vermoedelijk gecompromitteerd systeem.
- Als controle nadat een systeem is opgeschoond: staat er nog iets dat blijft terugkomen?

## Commando's

Alle commando's hieronder lezen alleen. Start eventueel een verhoogde PowerShell voor volledige taakdetails.

Geplande taken die niet uitgeschakeld zijn, met de uit te voeren actie:

```powershell safe
Get-ScheduledTask | Where-Object State -ne 'Disabled' |
  Select-Object TaskPath, TaskName, State, @{n='Actie';e={($_.Actions | ForEach-Object { $_.Execute + ' ' + $_.Arguments }) -join '; '}} |
  Sort-Object TaskPath | Format-Table -AutoSize -Wrap
```

Services met hun uitvoerbare pad en startmodus, buiten de standaard Windows-map:

```powershell safe
Get-CimInstance Win32_Service |
  Where-Object { $_.PathName -notmatch 'C:\\Windows\\' } |
  Select-Object Name, DisplayName, State, StartMode, StartName, PathName | Format-List
```

Autostart-vermeldingen in het register (machine en huidige gebruiker):

```powershell safe
Get-ItemProperty 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Run','HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
```

Startmappen bekijken:

```powershell safe
Get-ChildItem "$env:ProgramData\Microsoft\Windows\Start Menu\Programs\Startup","$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup" -Force
```

## Beoordeling

| Let op | Waarom verdacht |
| --- | --- |
| Pad in `C:\Users\...`, `AppData`, `Temp` of `ProgramData` | Legitieme software staat meestal in `Program Files` of `Windows` |
| Actie met `powershell`, `cmd`, `mshta`, `wscript` en lange of versluierde argumenten | Veel gebruikt voor het starten van scripts |
| Naam die op een Windows-component lijkt maar net afwijkt | Camouflage |
| Aanmaakmoment dat samenvalt met het incident | Koppel aan de tijdlijn |

## Veelvoorkomende fouten

- Een afwijkend item meteen verwijderen. Leg eerst het bewijs vast (naam, pad, tijd, hash) en overleg bij een lopend onderzoek.
- Alleen `HKLM` controleren en `HKCU` vergeten.
- Concluderen dat een item kwaadaardig is omdat het onbekend is; zoek eerst de eigenaar en leverancier.

## Controle achteraf

1. Elk afwijkend item is gedocumenteerd met pad, account en vermoedelijke herkomst.
2. Na verwijdering is opnieuw gecontroleerd dat het item niet terugkomt (wat het opnieuw aanmaakt is dan nog actief).
3. Het onderzochte systeem staat in de tijdlijn.

> [!INFO] Sysinternals Autoruns toont dezelfde en nog meer autostartplekken in een venster. Dat is een apart hulpmiddel van Microsoft Sysinternals; download het alleen van de officiële bron.

---
id: windows-event-7045-4698-nieuwe-service-taak
title: Nieuwe service of geplande taak opsporen met events 7045 en 4698
category: security
subcategory: Detectie en respons
description: Met Get-WinEvent zoeken naar nieuw geinstalleerde services (event 7045) en nieuw aangemaakte geplande taken (event 4698) in een bepaalde periode.
kind: command
platform: Windows 10/11, Windows Server
difficulty: gemiddeld
tech: [Windows, PowerShell, Event Log]
tags: [7045, 4698, 4697, nieuwe service, scheduled task created, Get-WinEvent, FilterHashtable, event log, persistentie, Service Control Manager, detectie, logboek]
wp: [P2-K2-W2]
related: [event-viewer-get-winevent-wevtutil, windows-security-event-ids-4624-4625, windows-auditbeleid-auditpol-4688, windows-persistentie-controleren-taken-services-runkeys]
rights: Het Security-logboek lezen vereist een verhoogde prompt of leesrechten op dat logboek
status: practice
errorcodes: [7045, 4698]
source: Microsoft Learn - Get-WinEvent | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-winevent | unverified | niet live gecontroleerd
---

## Doel

Nieuwe services en geplande taken zijn een veelgebruikte manier om na een inbraak aanwezig te blijven. Windows logt deze wijzigingen, mits het juiste auditbeleid aanstaat.

## Wanneer gebruik je dit?

- Je zoekt naar wijzigingen rond het tijdstip van een incident.
- Je wilt een alarm of periodieke controle opzetten op onverwachte nieuwe services of taken.

## Wat staat waar

| Event | Logboek | Betekenis |
| --- | --- | --- |
| 7045 | System (bron Service Control Manager) | Een service is geinstalleerd |
| 4697 | Security | Een service is geinstalleerd (vereist auditing van beveiligingssysteem-extensie) |
| 4698 | Security | Een geplande taak is aangemaakt (vereist auditing van "Other Object Access Events") |

## Commando's

Nieuwe services van de afgelopen 7 dagen:

```powershell safe
Get-WinEvent -FilterHashtable @{LogName='System'; Id=7045; StartTime=(Get-Date).AddDays(-7)} |
  Select-Object TimeCreated, @{n='Service';e={$_.Properties[0].Value}}, @{n='Pad';e={$_.Properties[1].Value}}, @{n='Account';e={$_.Properties[4].Value}} |
  Format-Table -AutoSize -Wrap
```

Nieuwe geplande taken (Security-logboek, verhoogde prompt):

```powershell safe admin
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4698; StartTime=(Get-Date).AddDays(-7)} |
  Select-Object TimeCreated, @{n='Details';e={($_.Message -split "`n" | Select-Object -First 8) -join ' '}} | Format-List
```

Auditbeleid voor het aanmaken van taken controleren:

```powershell safe admin
auditpol /get /subcategory:"Other Object Access Events"
```

## Voorbeelduitvoer

```text output
TimeCreated          Service        Pad                                         Account
-----------          -------        ---                                         -------
2026-03-02 09:21:44  UpdateHelper   C:\ProgramData\uh\svc.exe                  LocalSystem
```

> [!VERIFIEER] De volgorde van `Properties[n]` in event 7045 kan per Windows-versie verschillen. Controleer eenmaal met `$e.Message` dat index 0 de servicenaam, 1 het pad en 4 het account is voordat je erop vertrouwt.

## Veelvoorkomende fouten

- Geen resultaten voor 4698 omdat het auditbeleid niet staat; dat betekent niet dat er niets is aangemaakt.
- `Get-WinEvent` meldt "No events were found": controleer periode, logboeknaam en rechten.
- Het Security-logboek is vol of overschreven (grootte te klein); log centraal door.

## Controle achteraf

1. Elke gevonden service of taak heeft een verklaring (installatie, patch, beheerder) of is als verdacht geregistreerd.
2. Het auditbeleid is gecontroleerd en zo nodig via beleid aangepast, niet handmatig per machine.
3. De logs zijn gekopieerd naar het dossier voordat je iets opschoont.

> [!INFO] Een nieuwe service in het logboek is vaak legitiem (software-installatie, updates). Het gaat om afwijkend pad, account en tijdstip.

---
id: windows-powershell-scriptblock-logging-4104
title: PowerShell Script Block Logging aanzetten en event 4104 lezen
category: security
subcategory: Detectie en respons
description: Script Block Logging via beleid of register inschakelen en gelogde PowerShell-code teruglezen met Get-WinEvent (event 4104).
kind: procedure
platform: Windows 10/11, Windows Server
difficulty: gevorderd
tech: [Windows, PowerShell, Event Log]
tags: [4104, script block logging, powershell logging, scriptblock, Microsoft-Windows-PowerShell/Operational, detectie, EnableScriptBlockLogging, groepsbeleid, forensisch, logging]
wp: [P2-K2-W2]
related: [powershell-logging-transcript-functies, event-viewer-get-winevent-wevtutil, sysmon-installatie-events-concept, windows-auditbeleid-auditpol-4688]
rights: Beleid of registerwijziging in HKLM vereist beheerrechten
status: practice
errorcodes: [4104]
source: Microsoft Learn - about_Logging_Windows | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_logging_windows | unverified | niet live gecontroleerd
---

## Doel

Veel aanvallen en ook beheer gebeuren via PowerShell. Met Script Block Logging legt Windows de uitgevoerde scriptcode vast (event 4104), ook als de code in het geheugen is gedecodeerd. Dat helpt bij onderzoek en detectie.

## Wanneer gebruik je dit?

- Je wilt achteraf kunnen nagaan welke PowerShell-code op een systeem is gedraaid.
- Je bouwt aan detectie op verdachte PowerShell-activiteit.

## Procedure

Voorkeur: schakel het in via groepsbeleid (Computerconfiguratie, Beheersjablonen, Windows-onderdelen, Windows PowerShell, "Turn on PowerShell Script Block Logging"). Voor een enkele testmachine kan het ook via het register.

```powershell change admin
New-Item -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ScriptBlockLogging' -Force | Out-Null
Set-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ScriptBlockLogging' -Name EnableScriptBlockLogging -Value 1 -Type DWord
```

Controleer de instelling:

```powershell safe
Get-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ScriptBlockLogging' -ErrorAction SilentlyContinue
```

Gelogde blokken van de laatste 24 uur lezen (beperk het aantal; het logboek kan groot zijn):

```powershell safe
Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-PowerShell/Operational'; Id=4104; StartTime=(Get-Date).AddDays(-1)} -MaxEvents 50 |
  Select-Object TimeCreated, @{n='Code';e={$_.Message.Substring(0,[Math]::Min(300,$_.Message.Length))}} | Format-List
```

## Veelvoorkomende fouten

- Aanzetten en de logboekgrootte niet aanpassen: oude events worden snel overschreven.
- Aannemen dat 4104 alles toont; scripts met bepaalde onderdelen of andere hosts kunnen anders gelogd worden.
- Wachtwoorden of geheimen in scripts komen in dit logboek terecht. Beperk toegang tot het logboek.

## Controle achteraf

1. Voer een onschuldige test uit (`Get-Date`) en controleer of een 4104-event verschijnt.
2. Controleer de maximale logboekgrootte en het doorsturen naar centrale logging.

> [!WAARSCHUWING] Gelogde scripts kunnen geheimen bevatten. Behandel het logboek als gevoelig en geef alleen securitypersoneel leestoegang.

---
id: linux-triage-aanmeldingen-last-lastb-who
title: Linux-triage: aanmeldingen controleren met last, lastb, who en lastlog
category: security
subcategory: Detectie en respons
description: Op een eigen Linux-systeem controleren wie er is ingelogd, wie er nu actief is en welke mislukte pogingen zijn gedaan, met last, lastb, who, w en lastlog.
kind: command
platform: Linux (Debian, Ubuntu, RHEL)
difficulty: beginner
tech: [Linux, Bash]
tags: [last, lastb, who, w, lastlog, aanmeldingen, login geschiedenis, wtmp, btmp, triage, verdachte login, ssh sessies, linux incident]
wp: [P2-K2-W2]
related: [ssh-aanvallen-auth-log-analyseren-linux, verdachte-processen-netwerkverbindingen, bewijs-veiligstellen-forensisch, inlogaanvallen-brute-force-spraying-herkennen]
rights: lastb en het lezen van btmp vereisen root
status: practice
source: man7.org - last(1) | https://man7.org/linux/man-pages/man1/last.1.html | unverified | niet live gecontroleerd
---

## Doel

Een snelle eerste blik op wie het systeem gebruikt of heeft gebruikt. Alleen gebruiken op systemen die je beheert of waar je toestemming voor hebt.

## Wanneer gebruik je dit?

- Je vermoedt dat een account is misbruikt.
- Je wilt vaststellen of een login bij een incident paste (tijd, bron, account).

## Commando's

Nu ingelogde gebruikers en wat ze doen:

```bash safe
who
w
```

Recente succesvolle logins met bron-IP als getal (laatste 20):

```bash safe
last -n 20 -i
```

Mislukte pogingen (bestand `/var/log/btmp`, root nodig):

```bash safe admin
sudo lastb -n 20 -i
```

Laatste login per account, en accounts die nooit zijn ingelogd laten zien:

```bash safe
lastlog | head -30
```

## Parameters

| Optie | Betekenis |
| --- | --- |
| `-n 20` | Toon 20 regels |
| `-i` | Toon IP-adressen als getal in plaats van hostnamen |
| `-F` | Toon volledige datum en tijd (bij `last`) |

## Voorbeeld

```text output
admin    pts/0        203.0.113.45     Mon Mar  2 03:12   still logged in
jansen   pts/1        192.168.20.14    Mon Mar  2 08:55 - 09:40  (00:45)
reboot   system boot  5.15.0-91-generic Sun Mar  1 22:01   still running
```

Een login van `admin` om 03:12 vanaf een extern adres is hier het onderzoeken waard als niemand die login kan verklaren.

## Veelvoorkomende fouten

- Vergeten dat `wtmp` en `btmp` roteren; oudere data staat in `wtmp.1` (`last -f /var/log/wtmp.1`).
- Aannemen dat deze bestanden niet te manipuleren zijn: een aanvaller met root kan ze wijzigen. Vergelijk met `/var/log/auth.log` (Debian/Ubuntu) of `/var/log/secure` (RHEL) en centrale logs.
- Alleen kijken naar `last`; mislukte pogingen staan in `lastb`.

## Controle achteraf

1. Elke onverklaarde login is genoteerd met tijd, account en bron.
2. De bevindingen zijn vergeleken met auth-logs en centrale logging.

> [!INFO] Een ingelogde sessie die je niet vertrouwt, beeindig je niet meteen: noteer eerst proces- en netwerkgegevens (zie het artikel over verdachte processen).

---
id: linux-persistentie-controleren-incident
title: Linux-persistentie controleren: cron, systemd, SSH-sleutels en profielbestanden
category: security
subcategory: Detectie en respons
description: Controleer op een eigen Linux-systeem de gebruikelijke plekken waar een aanvaller zich kan nestelen: cron, systemd-units en timers, authorized_keys en shell-profielen.
kind: procedure
platform: Linux (Debian, Ubuntu, RHEL)
difficulty: gemiddeld
tech: [Linux, Bash, systemd]
tags: [persistentie, persistence, cron, systemd, timers, authorized_keys, bashrc, profile, rc.local, backdoor, incident onderzoek, linux triage, ssh sleutels]
wp: [P2-K2-W2]
related: [linux-cron-crontab, linux-systemd-timers-naast-cron, ssh-hardening, verdachte-processen-netwerkverbindingen, linux-triage-aanmeldingen-last-lastb-who]
rights: Voor alle gebruikers is root nodig
status: practice
source: systemd documentatie | https://systemd.io/ | unverified | niet live gecontroleerd
---

## Doel

Na een inbraak wil een aanvaller toegang behouden. Op Linux gebeurt dat meestal via geplande taken, nieuwe units, een eigen SSH-sleutel of aanpassingen in shell-startbestanden.

## Wanneer gebruik je dit?

- Tijdens onderzoek van een mogelijk gecompromitteerde Linux-server die je beheert.
- Na het opschonen, om te controleren dat er niets achterblijft.

## Commando's

Crontabs van alle gebruikers en systeembrede cron:

```bash safe admin
sudo ls -l /etc/cron.d /etc/cron.daily /etc/cron.hourly /var/spool/cron/crontabs 2>/dev/null
sudo cat /etc/crontab
for u in $(cut -d: -f1 /etc/passwd); do sudo crontab -l -u "$u" 2>/dev/null | sed "s/^/$u: /"; done
```

Actieve timers en recent gewijzigde unitbestanden:

```bash safe
systemctl list-timers --all
sudo find /etc/systemd/system /usr/lib/systemd/system -name '*.service' -mtime -14 -ls
```

SSH-sleutels die inloggen toestaan:

```bash safe admin
sudo find /root /home -name authorized_keys -exec ls -l {} \; -exec cat {} \;
```

Startbestanden van shells recent gewijzigd:

```bash safe admin
sudo find /etc/profile /etc/profile.d /etc/bash.bashrc /root /home -maxdepth 2 \( -name '.bashrc' -o -name '.profile' -o -name '.bash_profile' -o -name '*.sh' \) -mtime -14 -ls
```

## Beoordeling

- Een sleutel in `authorized_keys` waarvan je de eigenaar niet kunt aanwijzen.
- Een cron-regel of unit die iets uit `/tmp`, `/dev/shm` of een verborgen map start.
- Commando's met `curl ... | sh`, `base64 -d` of verbindingen naar onbekende adressen.

## Veelvoorkomende fouten

- Verwijderen voordat je het bewijs hebt vastgelegd.
- Alleen de crontab van root bekijken.
- Vergeten dat `authorized_keys` ook elders kan staan als `AuthorizedKeysFile` in `sshd_config` is aangepast.

## Controle achteraf

1. Elk afwijkend item is vastgelegd (bestand, inhoud, tijdstempel) en verklaard of verwijderd.
2. Na herstart blijkt het niet terug te komen.
3. SSH-sleutels van gebruikers die niet meer bestaan zijn opgeruimd.

> [!WAARSCHUWING] Op een systeem waar een aanvaller root had, zijn de uitkomsten van deze commando's niet volledig te vertrouwen. Bij bevestigde compromittering is herinstallatie vanaf een schone bron vaak veiliger dan opschonen.

---
id: linux-gewijzigde-bestanden-suid-onderzoek
title: Recent gewijzigde bestanden en SUID-bestanden opsporen tijdens onderzoek
category: security
subcategory: Detectie en respons
description: Met find recent gewijzigde bestanden en SUID/SGID-bestanden op een eigen Linux-systeem inventariseren om afwijkingen rond een incident te vinden.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, find]
tags: [find, mtime, SUID, SGID, perm 4000, gewijzigde bestanden, newermt, incident onderzoek, linux triage, bestanden zoeken, tijdlijn]
wp: [P2-K2-W2]
related: [linux-find-recepten, bewijs-veiligstellen-forensisch, linux-persistentie-controleren-incident, incident-timeline-sjabloon]
rights: Voor systeembrede zoekopdrachten is root nodig
status: practice
source: man7.org - find(1) | https://man7.org/linux/man-pages/man1/find.1.html | unverified | niet live gecontroleerd
---

## Doel

Een incident laat vaak sporen na in bestandstijdstempels. Met `find` zoek je bestanden die rond het incident zijn gewijzigd en bestanden met bijzondere rechten (SUID/SGID) die er niet horen.

## Commando's

Bestanden gewijzigd in de laatste 2 dagen, beperkt tot de huidige bestandssysteemgrens:

```bash safe admin
sudo find / -xdev -type f -mtime -2 -not -path '/proc/*' -not -path '/var/lib/*' -ls 2>/dev/null | head -100
```

Bestanden gewijzigd in een venster rond het incident:

```bash safe admin
sudo find / -xdev -type f -newermt '2026-03-02 08:00' ! -newermt '2026-03-02 12:00' -ls 2>/dev/null
```

SUID- en SGID-bestanden:

```bash safe admin
sudo find / -xdev -type f \( -perm -4000 -o -perm -2000 \) -ls 2>/dev/null
```

Wereld-schrijfbare mappen met uitvoerbare bestanden:

```bash safe
find /tmp /var/tmp /dev/shm -type f -perm /111 -ls 2>/dev/null
```

## Parameters

| Optie | Betekenis |
| --- | --- |
| `-xdev` | Blijf op hetzelfde bestandssysteem |
| `-mtime -2` | Gewijzigd minder dan 2x24 uur geleden |
| `-newermt 'datum'` | Gewijzigd na het opgegeven tijdstip |
| `-perm -4000` | SUID-bit staat aan |
| `-ls` | Toon details (rechten, eigenaar, datum) |

## Veelvoorkomende fouten

- `mtime` is te vervalsen (`touch`). Gebruik het als aanwijzing, niet als bewijs.
- Eigen zoekopdrachten wijzigen `atime`; werk liever op een kopie of image als forensisch bewijs nodig is.
- De lijst SUID-bestanden niet vergelijken met een bekende basis (bijvoorbeeld een schone installatie of eerdere inventarisatie).

## Controle achteraf

1. Afwijkende bestanden zijn genoteerd met pad, eigenaar, rechten en tijd en toegevoegd aan de tijdlijn.
2. De SUID-lijst is bewaard als referentie voor volgende controles.

> [!LET OP] Bij een juridisch of verzekeringstraject: voer deze zoekopdrachten niet uit op het originele systeem zonder overleg; maak eerst een image volgens de forensische richtlijnen.

---
id: webserver-accesslog-aanvallen-analyseren
title: Webserver-accesslogs analyseren op aanvalspatronen
category: security
subcategory: Detectie en respons
description: Met grep, awk en sort in nginx- of Apache-accesslogs zoeken naar scans, brute-force op inlogpagina's en verdachte verzoeken op een eigen webserver.
kind: procedure
platform: Linux, nginx, Apache
difficulty: gemiddeld
tech: [Linux, nginx, Apache, Bash]
tags: [accesslog, access.log, nginx, apache, webserver logs, log analyse, grep, awk, sort, uniq, 404, 401, 403, scan, wp-login, path traversal, sqli, aanvalspatronen]
wp: [P2-K2-W2]
related: [owasp-top-10-basis-beheer, linux-grep-regex-basis, linux-tekstverwerking-awk-sed-cut-sort, ssh-aanvallen-auth-log-analyseren-linux, inlogaanvallen-brute-force-spraying-herkennen]
rights: Leesrechten op de weblogs (vaak root of de groep adm)
status: practice
source: nginx documentatie - logging | https://nginx.org/en/docs/ | unverified | niet live gecontroleerd
---

## Doel

Accesslogs laten zien wie wat opvraagt. Met een paar standaardcommando's zie je scanners, inlogaanvallen en pogingen om kwetsbaarheden te misbruiken op je eigen webserver.

## Aanname over het logformaat

De voorbeelden gaan uit van het standaard "combined"-formaat: `IP - - [datum] "METHODE pad HTTP/x" status grootte "referer" "user-agent"`. Veld 1 is het IP, veld 9 de statuscode, veld 7 het pad. Wijkt jouw formaat af, pas de veldnummers aan.

## Commando's

Top 10 IP-adressen op aantal verzoeken:

```bash safe
awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -10
```

Verdeling van statuscodes:

```bash safe
awk '{print $9}' /var/log/nginx/access.log | sort | uniq -c | sort -rn
```

Veel 401/403 op de inlogpagina per IP (brute-force-indicatie):

```bash safe
grep 'POST /wp-login.php' /var/log/nginx/access.log | awk '$9==401 || $9==403 || $9==200 {print $1}' | sort | uniq -c | sort -rn | head
```

Verdachte patronen zoeken (path traversal, SQL-sleutelwoorden, shell-pogingen):

```bash safe
grep -E '\.\./|%2e%2e|union.+select|/etc/passwd|cmd=|/bin/sh' /var/log/nginx/access.log | head -50
```

## Beoordeling

- Eén IP met honderden 404's achter elkaar: waarschijnlijk een scanner.
- Veel POST's op een inlogpagina met 200 of 302 na veel mislukte pogingen: mogelijk geslaagde brute-force.
- Een patroon in de URL is geen bewijs van succes; kijk naar de statuscode en antwoordgrootte.

## Veelvoorkomende fouten

- Achter een load balancer of CDN staat het IP van de balancer in veld 1. Gebruik de header `X-Forwarded-For` als die gelogd wordt.
- Geroteerde logs vergeten (`access.log.1`, `.gz` met `zgrep`).
- Blokkeren op basis van een enkel patroon zonder te kijken naar valse positieven.

## Controle achteraf

1. Verdachte IP's en tijdstippen staan in het dossier.
2. Heb je geblokkeerd (firewall, WAF), noteer wat en waarom en zet een einddatum.
3. Is een verzoek geslaagd (200 op iets gevoeligs), behandel het als incident.

> [!INFO] Voer analyses uit op een kopie van de logs wanneer je ze later als bewijs wilt gebruiken.

---
id: windows-eventlog-analyse-group-object
title: Windows-events analyseren met Get-WinEvent en Group-Object
category: security
subcategory: Detectie en respons
description: Mislukte aanmeldingen (4625) tellen per account en bron-IP met Get-WinEvent, Group-Object en Select-String om patronen te vinden.
kind: script
platform: Windows 10/11, Windows Server
difficulty: gevorderd
tech: [Windows, PowerShell]
tags: [Get-WinEvent, Group-Object, Select-String, 4625, brute force, log analyse, PowerShell, Properties, IpAddress, TargetUserName, tellen, top bronnen]
wp: [P2-K2-W2]
related: [windows-security-event-ids-4624-4625, event-viewer-get-winevent-wevtutil, inlogaanvallen-brute-force-spraying-herkennen, windows-event-7045-4698-nieuwe-service-taak]
rights: Lezen van het Security-logboek vereist een verhoogde prompt
status: practice
errorcodes: [4625]
source: Microsoft Learn - Get-WinEvent | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-winevent | unverified | niet live gecontroleerd
---

## Doel

Een logboek met duizenden events is niet te lezen. Door te groeperen en te tellen zie je in een paar regels welke account of bron opvalt.

## Commando's

Mislukte aanmeldingen van de afgelopen 24 uur tellen per account en bron-IP:

```powershell safe admin
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625; StartTime=(Get-Date).AddHours(-24)} |
  ForEach-Object { [pscustomobject]@{ Account=$_.Properties[5].Value; Bron=$_.Properties[19].Value } } |
  Group-Object Account, Bron | Sort-Object Count -Descending | Select-Object -First 15 Count, Name
```

Tekstbestand doorzoeken (bijvoorbeeld een geexporteerd IIS-log) op een patroon en tellen per statuscode:

```powershell safe
Select-String -Path .\u_ex260302.log -Pattern ' 401 ' | Measure-Object | Select-Object Count
```

Events exporteren naar CSV voor verdere analyse:

```powershell change
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625; StartTime=(Get-Date).AddDays(-1)} |
  Select-Object TimeCreated, Id, @{n='Account';e={$_.Properties[5].Value}}, @{n='Bron';e={$_.Properties[19].Value}} |
  Export-Csv .\4625.csv -NoTypeInformation -Encoding UTF8
```

## Voorbeeld

```text output
Count Name
----- ----
  412 administrator, 203.0.113.45
   38 jansen, 192.168.20.14
```

## Veelvoorkomende fouten

- De indexen van `Properties` kloppen niet bij een andere Windows-versie of ander eventtype.

> [!VERIFIEER] Controleer met `$e.Message` voor 1 event dat index 5 de accountnaam en index 19 het bron-IP is, voordat je op de telling vertrouwt.

- Een 4625-event met bron `-` of `::1`: lokale of netwerkloze poging; interpretatie hangt af van het inlogtype.
- Groeperen op een veld dat bij ieder event anders is (zoals tijd), waardoor elk event een eigen groep wordt.

## Controle achteraf

1. Controleer een telling steekproefsgewijs met Event Viewer.
2. Bewaar het exportbestand veilig; het bevat accountnamen en IP-adressen.

> [!LET OP] Een exportbestand met inloggegevens van gebruikers valt onder privacyregels. Bewaar het beperkt en verwijder het na afloop.

---
id: inlogaanvallen-brute-force-spraying-herkennen
title: Inlogaanvallen herkennen: brute force, password spraying en credential stuffing
category: security
subcategory: Detectie en respons
description: Het verschil tussen brute force, password spraying en credential stuffing, en hoe je elk patroon in authenticatielogs herkent.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Authenticatie, Logging]
tags: [brute force, password spraying, credential stuffing, inlogaanval, mislukte logins, account lockout, detectie, patroon, impossible travel, verdachte login, authentication logs]
wp: [P2-K2-W2]
related: [windows-security-event-ids-4624-4625, ssh-aanvallen-auth-log-analyseren-linux, linux-fail2ban-ssh-bescherming, mfa-authenticatie, windows-eventlog-analyse-group-object]
status: general
source: MITRE ATT&CK - Credential Access | https://attack.mitre.org/ | unverified | niet live gecontroleerd
---

## Doel

Elke aanval op wachtwoorden laat een ander patroon achter in de logs. Wie het patroon kent, kiest de juiste detectie en tegenmaatregel.

## De drie varianten

| Aanval | Werkwijze | Patroon in de logs | Tegenmaatregel |
| --- | --- | --- | --- |
| Brute force | Veel wachtwoorden proberen tegen één account | Veel mislukkingen voor één account, vaak vanaf één bron | Lockout of vertraging, MFA, blokkeren bron |
| Password spraying | Eén of enkele veelgebruikte wachtwoorden proberen tegen veel accounts | Weinig pogingen per account, veel accounts, vaak vanaf één of weinig bronnen | MFA, wachtwoordbeleid, detectie op aantal accounts per bron |
| Credential stuffing | Gelekte combinaties van gebruikersnaam en wachtwoord uit andere diensten proberen | Pogingen met veel verschillende accounts, mix van succes en mislukking, vaak veel bronnen | MFA, gelekte wachtwoorden blokkeren, rate limiting |

## Wat te meten

1. Mislukkingen per account per tijdvenster.
2. Aantal verschillende accounts per bron-IP per tijdvenster.
3. **Geslaagde login na veel mislukkingen** van dezelfde bron: het gevaarlijkste signaal.
4. Logins op ongewone tijden, plaatsen of via legacy-protocollen.

## Praktisch

- Windows: events 4625 (mislukt) en 4624 (geslaagd), zie het artikel over de event-ID's en de groeperingsscript.
- Linux: `Failed password` en `Accepted password` in auth-logs.
- Web: statuscodes en POST's op inlogpagina's.

## Veelvoorkomende fouten

- Alleen op lockout-meldingen letten; spraying blijft bewust onder de lockout-drempel.
- Het bron-IP blokkeren en denken dat het klaar is, terwijl een geslaagde login er al tussen zat.
- Geen centrale logging, waardoor je pogingen over meerdere systemen niet kunt samenvoegen.

## Controle achteraf

1. Bij een geslaagde login na mislukkingen: behandel het account als gecompromitteerd (zie de accountprocedure).
2. MFA staat aan op bereikbare diensten.
3. Er is een alarm op het patroon, niet alleen op losse mislukkingen.

> [!TIP] Zet bij blokkeren altijd een einddatum en reviewmoment, en voorkom dat je klanten of eigen collega's achter een gedeeld NAT-adres buitensluit.

---
id: ioc-concept-verzamelen-delen
title: Indicators of Compromise (IOC): wat ze zijn en hoe je ze gebruikt
category: security
subcategory: Detectie en respons
description: Wat een IOC is (hash, IP, domein, bestandsnaam, registersleutel), hoe je ze verzamelt, gebruikt voor detectie en deelt, en wat de beperkingen zijn.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Threat intelligence, Detectie]
tags: [IOC, indicators of compromise, indicator, hash, SHA-256, malicious ip, domein, threat intelligence, TLP, STIX, MISP, IOA, detectie, bedreigingsinformatie]
wp: [P2-K2-W2]
related: [incidentrespons-fasen, logbeheer-siem-concept, edr-xdr-antivirus-detectie, mitre-attack-concept-gebruik]
status: general
source: MITRE ATT&CK | https://attack.mitre.org/ | unverified | niet live gecontroleerd
---

## Doel

Een IOC is een waarneembaar spoor dat wijst op een eerdere of lopende compromittering. Tijdens een incident verzamel je ze om te zoeken naar andere geraakte systemen en om herhaling te detecteren.

## Typen IOC

| Type | Voorbeeld | Houdbaarheid |
| --- | --- | --- |
| Bestandshash | SHA-256 van een malwarebestand | Kort: één wijziging verandert de hash |
| IP-adres | Command-and-control-server | Kort tot middel: adressen wisselen |
| Domeinnaam of URL | Phishingdomein, downloadlocatie | Middel |
| Bestandsnaam of pad | Dropped file in een gebruikersmap | Kort |
| Registersleutel, taaknaam, mutex | Persistentie-artefact | Middel |
| Gedrag (techniek) | PowerShell dat een script van internet laadt | Lang |

> [!INFO] Gedrag-indicatoren (vaak IOA, Indicators of Attack, genoemd) zijn duurzamer dan hashes en IP's, maar lastiger te detecteren zonder goede logging.

## Hoe je ze gebruikt

1. Verzamel IOC's uit het onderzoek (processen, verbindingen, bestanden, mailheaders).
2. Zoek ze terug in je logs, proxy, DNS, EDR en e-mail om andere geraakte systemen te vinden.
3. Zet ze, waar mogelijk, in blokkeer- en detectielijsten, met een vervaldatum.
4. Deel ze met betrokkenen volgens afspraak (bijvoorbeeld met het Traffic Light Protocol: TLP, om de deelgrenzen aan te geven).

Een bestandshash berekenen op een eigen systeem:

```powershell safe
Get-FileHash -Algorithm SHA256 .\verdacht.exe
```

```bash safe
sha256sum verdacht.bin
```

## Veelvoorkomende fouten

- IOC's blind overnemen uit publieke lijsten: valse positieven door hergebruikte of onschuldige adressen.
- Geen vervaldatum, waardoor lijsten vervuilen.
- Alleen hashes verzamelen en zo gedrag missen.
- Een verdacht bestand uploaden naar een publieke scanner terwijl het vertrouwelijke gegevens bevat.

## Controle achteraf

1. IOC's staan met bron, datum en betrouwbaarheid in het dossier.
2. Alle logbronnen zijn doorzocht op de IOC's, niet alleen het eerste systeem.
3. Delen is afgestemd op afspraken en privacyregels.

---
id: mitre-attack-concept-gebruik
title: MITRE ATT&CK: opbouw en praktisch gebruik bij detectie en respons
category: security
subcategory: Detectie en respons
description: Wat MITRE ATT&CK is (tactieken, technieken), en hoe je het gebruikt om incidenten te beschrijven, detectiedekking te beoordelen en oefeningen te plannen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Threat intelligence, Detectie]
tags: [MITRE ATT&CK, attack framework, tactieken, technieken, TTP, detectiedekking, threat model, adversary, kill chain, matrix, ATT&CK Navigator, technique id, blue team]
wp: [P2-K2-W2]
related: [cyber-kill-chain-concept, ioc-concept-verzamelen-delen, logbeheer-siem-concept, incidentrespons-tabletop-oefening]
status: general
source: MITRE ATT&CK | https://attack.mitre.org/ | unverified | niet live gecontroleerd
---

## Doel

MITRE ATT&CK is een openbare kennisbank met gedragingen van aanvallers, beschreven in tactieken (het doel) en technieken (de manier). Het geeft teams een gemeenschappelijke taal.

## Opbouw

| Begrip | Betekenis | Voorbeeld |
| --- | --- | --- |
| Tactiek | Wat wil de aanvaller bereiken in deze fase | Initial Access, Execution, Persistence, Credential Access, Lateral Movement, Exfiltration |
| Techniek | Hoe bereikt hij dat | Phishing, Scheduled Task/Job, Brute Force |
| Subtechniek | Specifiekere variant | Password Spraying onder Brute Force |
| Mitigatie en detectie | Per techniek beschreven tegenmaatregelen en databronnen | Logbronnen die de techniek zichtbaar maken |

Technieken hebben een ID (bijvoorbeeld T1110 voor Brute Force). Controleer een ID altijd op de officiële site voordat je hem in een rapport zet.

## Praktisch gebruik

1. **Incident beschrijven:** koppel elke waarneming aan een tactiek en techniek. Zo is een tijdlijn voor anderen leesbaar en vergelijkbaar.
2. **Detectiedekking:** maak een lijst van relevante technieken en markeer welke je met logs en alarmen kunt zien. De gaten zijn je verbeterlijst.
3. **Oefeningen:** gebruik een bekend scenario als script voor een tabletop-oefening.
4. **Prioriteit:** richt je op technieken die bij jouw bedreigingsbeeld passen, niet op de volledige matrix.

## Veelvoorkomende fouten

- De matrix als afvinklijst gebruiken: "alle technieken gedekt" bestaat niet.
- Een techniek koppelen op basis van naamgelijkenis zonder de beschrijving te lezen.
- Detectiedekking claimen zonder het te testen met een veilige simulatie in een testomgeving.

## Controle achteraf

1. Elke bevinding in het incidentrapport heeft een tactiek (en waar mogelijk een techniek).
2. De detectiegaten staan in een verbeterplan met eigenaar.

> [!INFO] ATT&CK beschrijft gedrag, geen volgorde: aanvallers slaan fasen over of herhalen ze.

---
id: cyber-kill-chain-concept
title: Cyber Kill Chain: zeven fasen van een aanval en waar je ingrijpt
category: security
subcategory: Detectie en respons
description: De zeven fasen van de Cyber Kill Chain, met per fase voorbeelden van detectie en verstoring, en de beperkingen van het model.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Threat modelling]
tags: [cyber kill chain, kill chain, lockheed martin, fasen aanval, reconnaissance, weaponization, delivery, exploitation, installation, command and control, actions on objectives, aanvalsketen]
wp: [P2-K2-W2]
related: [mitre-attack-concept-gebruik, incidentrespons-fasen, ioc-concept-verzamelen-delen, edr-xdr-antivirus-detectie]
status: general
source: Lockheed Martin - Cyber Kill Chain | https://www.lockheedmartin.com/ | unverified | niet live gecontroleerd
---

## Doel

De Cyber Kill Chain beschrijft een aanval als een keten van zeven stappen. Verbreek je een schakel, dan stopt de aanval of wordt hij duurder. Het model helpt bij het kiezen van maatregelen per fase.

## De zeven fasen

| Fase | Wat gebeurt er | Voorbeeld van detectie of verstoring |
| --- | --- | --- |
| 1. Reconnaissance | Informatie verzamelen over het doelwit | Weinig zichtbaar; beperk publieke informatie, let op scans |
| 2. Weaponization | Aanvalsmiddel voorbereiden | Buiten jouw zicht; threat intelligence |
| 3. Delivery | Levering (mail, link, USB) | Mailfilter, SPF/DKIM/DMARC, awareness |
| 4. Exploitation | Misbruik van een zwakte | Patchen, ASR-regels, EDR |
| 5. Installation | Malware of toegang installeren | Applicatiebeheer, EDR, controle van persistentie |
| 6. Command and Control | Aanvaller bestuurt het systeem op afstand | Uitgaand verkeer filteren, DNS- en proxylogs |
| 7. Actions on Objectives | Doel bereiken: data stelen, versleutelen, saboteren | Back-ups, segmentatie, DLP, alarmen op afwijkend gedrag |

## Praktisch gebruik

1. Zet bij een incident de waarnemingen in de fasen; zie hoe ver de aanvaller kwam.
2. Controleer per fase of je minstens één preventieve en één detecterende maatregel hebt.
3. Gebruik het naast MITRE ATT&CK: de kill chain geeft het grote plaatje, ATT&CK de details.

## Beperkingen

- Het model is lineair, echte aanvallen zijn dat niet (bijvoorbeeld misbruik met gestolen inloggegevens slaat fasen over).
- Het kijkt vooral naar de buitenkant; interne bedreigingen en cloud-identiteitsaanvallen passen minder goed.

## Veelvoorkomende fouten

- Alleen in de latere fasen investeren (herstel) en vroege fasen negeren.
- Aannemen dat een maatregel in fase 3 de rest overbodig maakt.

## Controle achteraf

1. Per fase is een maatregel of een besluit om het risico te accepteren vastgelegd.
2. Het model is gebruikt in de review om zwakke schakels aan te wijzen.

---
id: post-incident-review-blameless-sjabloon
title: Post-incident review (blameless): sjabloon en werkwijze
category: security
subcategory: Detectie en respons
description: Een vaste opzet voor een evaluatie na een incident, gericht op oorzaken en verbeteracties in plaats van op schuld, met een invulbaar sjabloon.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Incident response]
tags: [post-incident review, PIR, evaluatie, lessons learned, blameless, retrospective, root cause, oorzaakanalyse, verbeteracties, postmortem, nabespreking]
wp: [P2-K2-W2, P2-K2-W1]
related: [incidentrespons-fasen, incident-timeline-sjabloon, incident-afsluiting-checklist, incidentrespons-tabletop-oefening]
status: general
source: NIST SP 800-61 (Computer Security Incident Handling Guide) | https://csrc.nist.gov/ | unverified | niet live gecontroleerd
---

## Doel

Na een incident leer je alleen iets als je het systematisch bespreekt. "Blameless" betekent dat je fouten ziet als een zwakte in proces of ontwerp, niet als falen van een persoon. Zo durven mensen eerlijk te zijn.

## Wanneer gebruik je dit?

- Binnen ongeveer een tot twee weken na een incident van niveau hoog of kritiek, of wanneer iets ongebruikelijks gebeurde.
- Ook bij bijna-incidenten (een aanval die net mislukte).

## Werkwijze

1. Verzamel vooraf de tijdlijn en de feiten.
2. Nodig alle betrokken rollen uit, met een neutrale gespreksleider.
3. Loop de tijdlijn door; vraag bij elke stap "wat wisten we toen" in plaats van "waarom deed je dit".
4. Zoek onderliggende oorzaken (bijvoorbeeld met de "vijf keer waarom").
5. Maak verbeteracties met eigenaar en einddatum.

## Sjabloon

```text safe
POST-INCIDENT REVIEW  -  incident <nummer>
Datum review / deelnemers:
Samenvatting (3 zinnen):
Impact (systemen, gebruikers, data, duur, kosten indien bekend):
Tijdlijn (verwijs naar tijdlijnbestand):
Wat ging goed:
Wat ging minder goed:
Hoe is het ontdekt en hoe snel (detectietijd, reactietijd, hersteltijd):
Onderliggende oorzaken (techniek, proces, mens-en-organisatie):
Verbeteracties:  actie | eigenaar | einddatum | status
Aanpassing aan procedures, detectie of training nodig?
Is er een melding verplicht geweest en op tijd gedaan?
```

## Veelvoorkomende fouten

- Namen van personen als oorzaak noemen.
- Acties zonder eigenaar of datum, die nooit worden uitgevoerd.
- De review overslaan omdat het incident "klein" was; juist daar zit de goedkope les.

## Controle achteraf

1. Elke actie staat in een volgsysteem en wordt na de einddatum gecontroleerd.
2. Het rapport is gedeeld met de betrokkenen volgens het communicatieplan.
3. Relevante procedures of detectieregels zijn aangepast.

> [!TIP] Meet over incidenten heen dezelfde tijden (ontdekking, indamming, herstel). Trends laten zien of het beter gaat.

---
id: incident-timeline-sjabloon
title: Tijdlijn van een incident opstellen (sjabloon)
category: security
subcategory: Detectie en respons
description: Hoe je een betrouwbare tijdlijn bouwt uit logs, meldingen en acties, met tijdzones, bronvermelding en een sjabloon in tabelvorm.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Incident response, Logging]
tags: [tijdlijn, timeline, incident timeline, tijdzone, UTC, logcorrelatie, forensisch, chronologie, sjabloon, bewijs, bronvermelding]
wp: [P2-K2-W2]
related: [incident-intake-registratie-formulier, bewijs-veiligstellen-forensisch, post-incident-review-blameless-sjabloon, linux-gewijzigde-bestanden-suid-onderzoek]
status: general
source: NIST SP 800-61 (Computer Security Incident Handling Guide) | https://csrc.nist.gov/ | unverified | niet live gecontroleerd
---

## Doel

Een tijdlijn zet losse gebeurtenissen in volgorde: wat gebeurde wanneer, volgens welke bron, en wie deed wat. Hij is de basis voor het begrijpen van de aanval, voor melding aan externen en voor de review.

## Regels

1. Noteer tijden in UTC, of vermeld de tijdzone expliciet bij elke regel.
2. Noteer per regel de bron (logbestand, systeem, persoon) en of het een waarneming of een aanname is.
3. Controleer of de klokken van de bronsystemen gelijk lopen (NTP); noteer afwijkingen.
4. Registreer ook je eigen acties tijdens de respons, met tijd.
5. Werk de tijdlijn bij in plaats van een nieuwe te starten.

## Sjabloon

| Tijd (UTC) | Bron | Systeem/account | Gebeurtenis | Soort | Opmerking |
| --- | --- | --- | --- | --- | --- |
| 2026-03-02 08:05 | Mailgateway | m.devries | Mail met bijlage afgeleverd | waarneming | Afzender extern |
| 2026-03-02 08:14 | EDR | LAPTOP-FIN-07 | Macro start PowerShell | waarneming | Alarm |
| 2026-03-02 08:21 | Systeemlog 7045 | LAPTOP-FIN-07 | Nieuwe service geinstalleerd | waarneming | Pad in ProgramData |
| 2026-03-02 08:40 | Beheerder | LAPTOP-FIN-07 | Netwerk losgekoppeld | actie | Door security |

Een tijd van de lokale tijdzone naar UTC omzetten in PowerShell:

```powershell safe
(Get-Date '2026-03-02 09:14').ToUniversalTime().ToString('yyyy-MM-dd HH:mm \U\T\C')
```

## Veelvoorkomende fouten

- Tijden in verschillende zones door elkaar zetten (zomertijd en wintertijd).
- Aannames als feit noteren.
- De tijdlijn achteraf "mooier" maken en foute stappen weghalen.

## Controle achteraf

1. Elke regel heeft een bron die iemand anders kan terugvinden.
2. Gaten in de tijdlijn zijn benoemd als gat, niet ingevuld met gissingen.
3. De tijdlijn is toegevoegd aan het incidentdossier en gebruikt in de review.

> [!INFO] Een gestructureerde tijdlijn in een spreadsheet of CSV is te sorteren en te filteren; dat werkt prettiger dan vrije tekst.

---
id: datalek-melden-ap-72-uur-procedure
title: Datalek melden: beoordeling en meldprocedure (AVG, 72 uur)
category: security
subcategory: Detectie en respons
description: Het stappenplan voor het beoordelen of een datalek gemeld moet worden aan de toezichthouder en aan betrokkenen, met de 72-uurstermijn, inhoud van de melding en interne registratie.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [AVG, Privacy]
tags: [datalek, data breach, meldplicht, AVG, GDPR, 72 uur, Autoriteit Persoonsgegevens, AP, melding, betrokkenen, datalekregister, artikel 33, artikel 34, privacy]
wp: [P2-K2-W2, P2-K2-W1]
related: [privacyincident-eerste-triage-escalatie, avg-gdpr-privacy-voor-it-beheer, incident-communicatieplan-sjabloon, incident-ernstniveaus-prioriteitsmatrix]
status: general
source: AVG artikel 33 en 34 (EUR-Lex) | https://eur-lex.europa.eu/ | unverified | niet live gecontroleerd
source: Autoriteit Persoonsgegevens | https://autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd
---

## Doel

Een datalek is een inbreuk op de beveiliging die leidt tot vernietiging, verlies, wijziging of ongeoorloofde verstrekking van of toegang tot persoonsgegevens. De AVG stelt eisen aan melding en registratie. Dit artikel is een algemene werkwijze, geen juridisch advies: laat de beoordeling doen door de functionaris gegevensbescherming (FG) of privacyjurist.

## Wanneer gebruik je dit?

- Bij elk incident waarbij persoonsgegevens mogelijk zijn ingezien, verloren of gewijzigd.

## Stappenplan

1. **Meld direct intern** aan de FG of privacyverantwoordelijke. De organisatie is de verwerkingsverantwoordelijke; ben je verwerker, meld dan aan de verwerkingsverantwoordelijke volgens de verwerkersovereenkomst.
2. **Leg het moment van kennisnemen vast.** De termijn van 72 uur voor melding aan de toezichthouder loopt vanaf het moment dat de organisatie kennis heeft van het lek, tenzij het onwaarschijnlijk is dat het een risico voor de rechten en vrijheden van personen oplevert.
3. **Beoordeel het risico:** welke gegevens (gewone, bijzondere, financiele, identiteitsbewijzen), hoeveel personen, versleuteld of niet, kans op misbruik.
4. **Meld bij de toezichthouder** (in Nederland de Autoriteit Persoonsgegevens, via het meldloket) als er een risico is. Een eerste melding mag zonder volledige gegevens; vul later aan.
5. **Informeer betrokkenen** zonder onredelijke vertraging als het lek waarschijnlijk een hoog risico voor hen oplevert. Gebruik duidelijke taal.
6. **Registreer elk datalek**, ook als je niet meldt, met feiten, gevolgen, genomen maatregelen en onderbouwing van de beslissing.

## Inhoud van de melding (kort)

| Onderdeel | Voorbeeld |
| --- | --- |
| Aard van het lek | Laptop met klantbestand gestolen |
| Categorieen en aantallen | Naam, adres, e-mail; circa 1200 personen |
| Contactpunt | FG of privacyverantwoordelijke |
| Waarschijnlijke gevolgen | Phishing, identiteitsfraude |
| Genomen en voorgestelde maatregelen | Remote wipe, wachtwoordreset, voorlichting |

## Veelvoorkomende fouten

- Wachten met intern melden tot de oorzaak bekend is, waardoor de termijn verloopt.
- Niet melden omdat "er geen bewijs van misbruik is"; beoordeel het risico, niet het bewijs.
- Geen registratie van lekken die niet gemeld zijn.

## Controle achteraf

1. Het tijdstip van kennisname, de beslissing en de motivering staan in het register.
2. Bij melding: bevestiging en referentie van de toezichthouder zijn bewaard.
3. Verbeteracties uit de review zijn ingepland.

> [!WAARSCHUWING] Controleer de actuele regels en het meldformulier bij de toezichthouder. Termijnen en criteria hier zijn een samenvatting op basis van de AVG en niet live gecontroleerd.

---
id: phishing-mailheaders-analyseren
title: Phishing onderzoeken: e-mailheaders lezen
category: security
subcategory: Detectie en respons
description: Hoe je de headers van een verdachte e-mail leest (Received, Return-Path, Authentication-Results) om herkomst en echtheid te beoordelen, zonder bijlagen of links te openen.
kind: procedure
platform: Platformonafhankelijk (Outlook, Gmail, Exchange)
difficulty: gemiddeld
tech: [E-mail, SPF, DKIM, DMARC]
tags: [mailheaders, e-mailheaders, headers lezen, Received, Return-Path, Reply-To, Authentication-Results, SPF, DKIM, DMARC, spoofing, phishing analyse, message-id, header analyse]
wp: [P2-K2-W2]
related: [phishingincident-procedure, emailbeveiliging-spf-dkim-dmarc, phishing-herkennen-gebruikersinstructie, phishing-url-ontleden-veilig]
status: general
source: RFC 5322 Internet Message Format | https://www.rfc-editor.org/rfc/rfc5322 | general | niet live gecontroleerd
source: RFC 7208 SPF | https://www.rfc-editor.org/rfc/rfc7208 | general | niet live gecontroleerd
---

## Doel

De zichtbare afzender van een mail is makkelijk te vervalsen. De headers laten zien via welke servers het bericht kwam en of de afzenderdomeinen de controles hebben doorstaan.

## Wanneer gebruik je dit?

- Een gebruiker meldt een verdachte mail en je wilt de herkomst beoordelen.
- Je wilt weten of een mail echt van een intern of extern domein komt.

## Werkwijze

1. Vraag de gebruiker de mail als bijlage door te sturen (`.eml` of `.msg`), niet te "doorsturen" als gewone tekst; zo blijven headers intact.
2. Open de ruwe headers in een tekstviewer op een veilige beheerwerkplek. Open geen links of bijlagen.
3. Lees de headers en bepaal de herkomst.

## Belangrijke headers

| Header | Wat het zegt |
| --- | --- |
| `From` | Zichtbare afzender; vervalsbaar |
| `Return-Path` | Adres waar bounces naartoe gaan; vergelijk met `From` |
| `Reply-To` | Waar het antwoord heen gaat; afwijkend adres is een signaal |
| `Received` | Ketting van servers; **lees van onder naar boven**: de onderste is de eerste ontvanger na de afzender |
| `Authentication-Results` | Uitkomst van SPF, DKIM, DMARC bij jouw mailserver |
| `Message-ID` | Unieke id; domein erachter kan afwijken van de afzender |
| `X-...` headers | Extra gegevens van de (spam)filters, per leverancier verschillend |

## Voorbeeld

```text output
Authentication-Results: mx.voorbeeld.nl; spf=fail smtp.mailfrom=factuur-nl.example; dkim=none; dmarc=fail header.from=bank.example
Return-Path: <bounce@factuur-nl.example>
From: "Bank Support" <support@bank.example>
Reply-To: <helpdesk@freemail.example>
```

Hier wijkt het `Return-Path`-domein af van het `From`-domein, mislukken SPF en DMARC en wijkt `Reply-To` af: sterke aanwijzingen voor spoofing.

## Veelvoorkomende fouten

- Concluderen op basis van `spf=pass` alleen; een aanvaller met een eigen domein kan SPF laten slagen. Kijk of het geauthenticeerde domein bij `From` past (DMARC-uitlijning).
- Het bovenste `Received` als de afzender zien.
- De headers van de doorgestuurde mail van de helpdesk lezen in plaats van van het origineel.

## Controle achteraf

1. De bevindingen (afzenderdomein, IP uit de eerste `Received`, resultaat van SPF/DKIM/DMARC) staan in het ticket.
2. Het domein en IP zijn toegevoegd aan blokkeerlijsten of onderzoek volgens de phishingprocedure.
3. Zijn er meer ontvangers? Zoek de mail terug in het mailsysteem.

> [!WAARSCHUWING] Open nooit een verdachte bijlage of link op een gewone werkplek om te "kijken". Gebruik een geisoleerde omgeving of laat het securityteam het doen.

---
id: phishing-url-ontleden-veilig
title: Een verdachte URL ontleden zonder erop te klikken
category: security
subcategory: Detectie en respons
description: Een link in delen opsplitsen (schema, host, domein, pad) en misleiding herkennen zoals lookalike-domeinen en punycode, met PowerShell zonder de site te bezoeken.
kind: procedure
platform: Platformonafhankelijk (voorbeeld in PowerShell)
difficulty: beginner
tech: [PowerShell, URL, DNS]
tags: [url analyse, phishing link, lookalike domein, punycode, xn--, typosquatting, subdomein, ontleden, [uri], link controleren, redirect, verkorte link, homograph]
wp: [P2-K2-W2]
related: [phishingincident-procedure, phishing-mailheaders-analyseren, phishing-herkennen-gebruikersinstructie, emailbeveiliging-spf-dkim-dmarc]
status: practice
source: RFC 3986 URI Generic Syntax | https://www.rfc-editor.org/rfc/rfc3986 | general | niet live gecontroleerd
---

## Doel

Veel phishing werkt via een link die op een vertrouwde naam lijkt. Door de URL in delen te splitsen zie je welk domein werkelijk wordt bezocht.

## Anatomie van een URL

`https://login.bank.example.verdacht.test/pad/inlog.php?id=1`

| Deel | Waarde | Betekenis |
| --- | --- | --- |
| Schema | `https` | Protocol; zegt niets over betrouwbaarheid |
| Host | `login.bank.example.verdacht.test` | Volledige hostnaam |
| Registreerbaar domein | `verdacht.test` | Het deel dat telt: de laatste twee labels (bij gangbare extensies) |
| Subdomein | `login.bank.example` | Vrij te kiezen door de domeineigenaar |
| Pad en query | `/pad/inlog.php?id=1` | Pagina en parameters |

> [!INFO] Het domein staat links van het eerste `/`, en het meest rechtse deel van de host (voor de poort) is het belangrijkste. Een naam vooraan zegt niets.

## Commando's

PowerShell kan een URL ontleden zonder verbinding te maken:

```powershell safe
$u = [System.Uri]'https://login.bank.example.verdacht.test/pad/inlog.php?id=1'
$u.Scheme; $u.Host; $u.AbsolutePath; $u.Query
```

Een trucje met `@`: alles voor het `@` is gebruikersinfo, de echte host staat erachter:

```powershell safe
([System.Uri]'https://bank.example@verdacht.test/').Host
```

## Signalen

- Lookalike-domein: `bank-example.test`, `banc.example`, cijfer 0 voor letter o, `rn` voor `m`.
- Punycode (`xn--`): een domein met niet-Latijnse tekens dat op een bekend merk lijkt.
- Verkorte links (URL-shorteners) en meerdere redirects.
- Een `@` in de URL, een IP-adres als host, of een ongebruikelijke poort.
- Een geldig `https`-slot: ook phishingsites hebben vaak een geldig certificaat.

## Veelvoorkomende fouten

- Een link "even testen" door erop te klikken of er `curl` naartoe te doen vanaf een gewone werkplek: je maakt dan contact en kunt jezelf identificeren of malware binnenhalen.
- Verkorte links openen om te zien waar ze heen gaan.

## Controle achteraf

1. Het ontlede domein, de reden voor het oordeel en de bron (mail, tijd) staan in het ticket.
2. Het domein is gemeld aan het securityteam voor blokkering en onderzoek van andere ontvangers.

> [!WAARSCHUWING] Bezoek verdachte URL's alleen in een geisoleerde analyseomgeving en alleen als dat bij je taak hoort. Een reputatiecheck bij een externe dienst doet je organisatie niet zonder afstemming over de gevoeligheid van de link.

---
id: honeypot-canary-concept
title: Honeypots en canary-tokens: lokvogels voor detectie
category: security
subcategory: Detectie en respons
description: Wat honeypots, honey accounts en canary-tokens zijn, wanneer ze nuttig zijn voor vroege detectie en welke risico's je moet beheersen.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Detectie, Deception]
tags: [honeypot, honeytoken, canary token, lokvogel, deception, honey account, decoy, vroege detectie, alarm, valstrik, lage ruis]
wp: [P2-K2-W2]
related: [logbeheer-siem-concept, monitoring-alerts-ontwerpen-ruis, windows-security-event-ids-4624-4625, mitre-attack-concept-gebruik]
status: general
source: Thinkst Canary | https://canary.tools/ | unverified | niet live gecontroleerd
---

## Doel

Een honeypot is een systeem of gegeven dat geen legitieme gebruiker nodig heeft. Elke interactie ermee is daarom verdacht. Dat levert alarmen met weinig ruis.

## Soorten

| Soort | Wat is het | Voorbeeld |
| --- | --- | --- |
| Honeypot (systeem) | Nagebootste server of dienst | Een nep-fileserver die nooit in gebruik is |
| Honey account | Account dat nooit inlogt | Gebruiker "backup-admin" met aantrekkelijke naam en sterk wachtwoord |
| Honeytoken of canary | Bestand, link, sleutel of databaserij dat alarm geeft bij gebruik | Een document "wachtwoorden-2026.xlsx" op een share, of een nep API-sleutel |

## Wanneer is het nuttig?

- Je wilt laterale beweging of verkenning vroeg zien.
- Je hebt weinig detectiecapaciteit en wilt een eenvoudig signaal met weinig valse alarmen.

## Voorbeeld: alarm op een honey account (Windows)

Definieer een account dat nooit aanmeldt. Elke poging verschijnt in het Security-logboek van de domeincontroller of de machine; je kunt zoeken op de accountnaam:

```powershell safe admin
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625,4624,4768; StartTime=(Get-Date).AddDays(-1)} |
  Where-Object { $_.Message -match 'backup-admin' } | Select-Object TimeCreated, Id
```

> [!VERIFIEER] Controleer in jouw omgeving welke event-ID's (bijvoorbeeld 4768 voor Kerberos-ticketaanvragen) voor het honey account verschijnen; dit hangt af van auditbeleid en omgeving.

## Risico's en afspraken

1. Een honeypot mag nooit toegang geven tot het echte netwerk en niet als springplank dienen. Isoleer hem.
2. Houd hem onderhouden en gepatcht waar het kan; een verlaten lokvogel kan zelf een zwakte worden.
3. Stem gebruik af met beheer en juridische afdeling; leg vast wat je wel en niet mag registreren.
4. Zorg dat het alarm een duidelijke eigenaar en procedure heeft.
5. Gebruik alleen in je eigen omgeving; een honeypot is geen aanval op anderen.

## Veelvoorkomende fouten

- Een lokvogel die voor beheerders zelf aantrekkelijk is (scans, back-ups) en zo valse alarmen geeft; maak een uitzonderingslijst voor je eigen scanners.
- Een honey account met een zwak wachtwoord.
- Het alarm niet testen.

## Controle achteraf

1. Een testinteractie leidt aan een alarm bij de juiste persoon.
2. Het systeem of account is gedocumenteerd, zodat latere beheerders het niet per ongeluk opruimen.

---
id: pentest-versus-vulnerability-scan
title: Pentest of vulnerability scan: het verschil en wanneer je welke inzet
category: security
subcategory: Detectie en respons
description: Het verschil tussen een geautomatiseerde kwetsbaarhedenscan en een penetratietest, met doel, uitvoering, resultaat en voorwaarden zoals toestemming en afbakening.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Security testing]
tags: [pentest, penetratietest, vulnerability scan, kwetsbaarhedenscan, red team, bug bounty, rules of engagement, scope, toestemming, authorization, security assessment, verschil]
wp: [P2-K2-W2]
related: [kwetsbaarheden-scannen-nmap, kwetsbaarhedenbevindingen-opvolgen, vulnerability-management-cyclus, cve-cvss-kwetsbaarheden-uitleg]
status: general
source: NCSC - Aan de slag met pentesten | https://www.ncsc.nl/ | unverified | niet live gecontroleerd
---

## Doel

Beide testen zoeken zwakke plekken, maar ze beantwoorden verschillende vragen. Wie ze door elkaar haalt, koopt het verkeerde of trekt de verkeerde conclusie.

## Vergelijking

| Eigenschap | Vulnerability scan | Penetratietest |
| --- | --- | --- |
| Vraag | Welke bekende zwakheden hebben we? | Kan een aanvaller hiermee echt iets bereiken? |
| Uitvoering | Geautomatiseerd, herhaalbaar | Handmatig door ervaren testers, met tools |
| Diepte | Breed, veel systemen | Diep, gericht op ketens van zwakheden |
| Frequentie | Regelmatig (bijvoorbeeld wekelijks of maandelijks) | Periodiek of na grote wijziging (bijvoorbeeld jaarlijks) |
| Resultaat | Lijst met bevindingen en ernst | Rapport met aangetoond misbruik, risico en advies |
| Valse positieven | Komen voor, vergen validatie | Minder, want bevindingen worden aangetoond |
| Kosten | Laag per run | Hoger |

## Bijbehorende begrippen

- **Red team:** realistische aanval op de organisatie, inclusief detectie en respons, vaak met beperkte voorkennis bij de verdedigers.
- **Bug bounty:** publiek of besloten programma waarin onderzoekers kwetsbaarheden melden volgens vastgelegde regels.
- **Rules of engagement:** afspraken over scope, tijdvensters, toegestane technieken en contact bij problemen.

## Voorwaarden

1. **Schriftelijke toestemming** van de eigenaar van elk systeem in de scope. Zonder toestemming testen is strafbaar.
2. Afbakening: welke systemen, adressen, tijden; wat valt buiten de test.
3. Afspraken over gevoelige data, back-ups en een noodcontact.
4. Bij cloud en gehoste diensten: controleer de voorwaarden van de provider.

## Veelvoorkomende fouten

- Een scanrapport als pentest presenteren.
- Een pentest uitvoeren op een productiesysteem zonder herstelplan.
- Bevindingen niet opvolgen: het rapport verdwijnt in een la.

## Controle achteraf

1. Alle bevindingen hebben eigenaar, prioriteit en einddatum (zie het artikel over opvolgen).
2. Na herstel is hertest gedaan.

> [!GEVAAR] Scan of test nooit systemen die niet van jou zijn of waarvoor je geen schriftelijke toestemming hebt. Ook een "onschuldige" poortscan kan juridisch gevolgen hebben.

---
id: vulnerability-management-cyclus
title: Vulnerability management als terugkerende cyclus
category: security
subcategory: Detectie en respons
description: De doorlopende cyclus van inventariseren, scannen, beoordelen, herstellen en verifieren, met rollen, meetwaarden en een voorbeeldplanning.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Vulnerability management]
tags: [vulnerability management, kwetsbaarhedenbeheer, cyclus, asset inventaris, scannen, beoordelen, herstellen, verifieren, KPI, mean time to remediate, SLA, patchen, risicobeoordeling]
wp: [P2-K2-W2, P2-K2-W1]
related: [kwetsbaarhedenbevindingen-opvolgen, patchmanagement-procedure, cve-cvss-kwetsbaarheden-uitleg, patch-prioritering-kev-epss-cvss, pentest-versus-vulnerability-scan]
status: general
source: NIST SP 800-40 (Enterprise Patch Management) | https://csrc.nist.gov/ | unverified | niet live gecontroleerd
---

## Doel

Kwetsbaarheden verschijnen continu. Vulnerability management is geen eenmalige scan maar een vaste cyclus die ervoor zorgt dat je weet wat je hebt, wat er mis mee is en dat het wordt verholpen.

## De cyclus

1. **Inventariseren:** een actueel overzicht van systemen, software en eigenaren. Wat je niet kent, scan en patch je niet.
2. **Scannen en bronnen volgen:** geplande scans (authenticated waar mogelijk) en berichten van leveranciers en adviesdiensten.
3. **Beoordelen:** valideer de bevinding en bepaal het risico met ernst (CVSS), actief misbruik, blootstelling en belang van het systeem.
4. **Herstellen:** patch, configuratiewijziging, tijdelijke maatregel (mitigatie) of gedocumenteerde risicoacceptatie.
5. **Verifieren:** hertest of de bevinding weg is.
6. **Rapporteren en verbeteren:** meet en stuur bij.

## Meetwaarden (voorbeelden)

| Meting | Waarom |
| --- | --- |
| Aantal open kritieke bevindingen en hun leeftijd | Laat achterstand zien |
| Tijd tot herstel per ernstniveau | Meet of afgesproken termijnen gehaald worden |
| Scandekking (percentage systemen gescand) | Laat blinde vlekken zien |
| Aantal uitzonderingen en vervaldatums | Houdt risicoacceptatie beheersbaar |

## Voorbeeld van afspraken

Een voorbeeld, aan te passen aan je organisatie: kritiek binnen 7 dagen, hoog binnen 30 dagen, middel binnen 90 dagen, met een snellere termijn bij aangetoond actief misbruik op internetgerichte systemen.

## Veelvoorkomende fouten

- Alleen scannen en niet herstellen.
- Geen eigenaar per systeem, waardoor bevindingen blijven liggen.
- Het aantal bevindingen als doel zien in plaats van het risico.
- Systemen buiten het zicht van de scanner (schaduw-IT, cloud, mobiele apparaten).

## Controle achteraf

1. Elk systeem in scope heeft een eigenaar en is in de scanplanning opgenomen.
2. Open bevindingen hebben een einddatum en uitzonderingen een vervaldatum.
3. Er is een periodiek rapport naar management.

---
id: patch-prioritering-kev-epss-cvss
title: Patches prioriteren met CVSS, bekende misbruikbronnen (KEV) en EPSS
category: security
subcategory: Detectie en respons
description: Hoe je meerdere signalen combineert (CVSS-ernst, bevestigd misbruik, kans op misbruik, blootstelling, belang van het systeem) om te bepalen wat je eerst patcht.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Vulnerability management]
tags: [patchprioriteit, prioritering, CVSS, KEV, known exploited vulnerabilities, EPSS, exploit, zero-day, blootstelling, risicogebaseerd, patch volgorde, kritieke kwetsbaarheid]
wp: [P2-K2-W2, P2-K2-W1]
related: [cve-cvss-kwetsbaarheden-uitleg, patchmanagement-procedure, vulnerability-management-cyclus, kwetsbaarhedenbevindingen-opvolgen]
status: general
source: CISA Known Exploited Vulnerabilities Catalog | https://www.cisa.gov/ | unverified | niet live gecontroleerd
source: FIRST EPSS | https://www.first.org/epss/ | unverified | niet live gecontroleerd
---

## Doel

CVSS meet technische ernst, niet het risico voor jouw omgeving. Een score 9,8 op een systeem zonder bereikbare dienst is minder urgent dan een score 7,5 die actief wordt misbruikt op een internetgerichte server.

## Signalen

| Signaal | Wat het zegt | Waar |
| --- | --- | --- |
| CVSS-basisscore | Technische ernst (0,0 tot 10,0; kritiek is 9,0 en hoger, hoog 7,0 tot 8,9, middel 4,0 tot 6,9, laag 0,1 tot 3,9) | NVD, leveranciersadvies |
| KEV-lijst | Door CISA bijgehouden lijst van kwetsbaarheden waarvoor misbruik is vastgesteld | CISA-website |
| EPSS | Geschatte kans dat een kwetsbaarheid binnenkort wordt misbruikt (waarde tussen 0 en 1) | FIRST |
| Blootstelling | Bereikbaar vanaf internet of alleen intern | Eigen inventaris |
| Belang van het systeem | Bedrijfskritisch, bevat persoonsgegevens | Eigen BIA |
| Mitigaties aanwezig | Segmentatie, WAF, uitgeschakelde functie | Eigen omgeving |

## Voorbeeldbeslisregels

1. Staat de kwetsbaarheid op de KEV-lijst en is het systeem bereikbaar vanaf internet: **onmiddellijk**, buiten het gewone patchvenster.
2. Hoge CVSS en hoge EPSS op een kritiek systeem: binnen enkele dagen.
3. Hoge CVSS, lage EPSS, alleen intern bereikbaar: reguliere cyclus.
4. Geen patch beschikbaar: mitigatie (dienst uitzetten, firewallregel, tijdelijke configuratie) en vastleggen als uitzondering met vervaldatum.

## Veelvoorkomende fouten

- Alleen sorteren op CVSS.
- Het patchen van een internetgerichte systeem laten wachten omdat de omgevingsscore "laag" lijkt zonder te kijken naar misbruik.
- Patchen zonder test of herstelplan op kritieke systemen.

## Controle achteraf

1. Voor elke bevinding staan de signalen en de uitkomst in het register.
2. De status van een KEV-melding is bij herstel geverifieerd met een scan.

> [!INFO] De definities, schaalverdelingen en bronnen kunnen veranderen. Controleer bij gebruik de actuele documentatie van de CVSS-versie (3.1 of 4.0) en de bronnen.

---
id: monitoring-alerts-ontwerpen-ruis
title: Securityalarmen ontwerpen: weinig ruis, duidelijke actie
category: security
subcategory: Detectie en respons
description: Hoe je detectieregels en alarmen opzet met een duidelijke eigenaar, ernst en runbook, met voorbeelden van gebeurtenissen die altijd aandacht verdienen.
kind: reference
platform: Platformonafhankelijk (voorbeelden Windows)
difficulty: gevorderd
tech: [Monitoring, SIEM]
tags: [alert, alarm, detectieregel, ruis, alert fatigue, runbook, drempel, correlatie, SIEM use-case, event 1102, 4720, 4728, 4732, audit log gewist, tuning, valse positieven]
wp: [P2-K2-W2]
related: [logbeheer-siem-concept, centrale-logbron-onboarding-validatie, windows-security-event-ids-4624-4625, honeypot-canary-concept]
status: general
source: Microsoft Learn - Security auditing | https://learn.microsoft.com/en-us/windows/security/ | unverified | niet live gecontroleerd
---

## Doel

Een alarm dat niemand serieus neemt is erger dan geen alarm. Goede detectie is gericht, heeft een eigenaar en leidt tot een vooraf bedachte handeling.

## Ontwerpprincipes

1. **Begin bij het risico:** welke gebeurtenis zou je echt willen weten? Bouw daar een regel voor.
2. **Eén alarm, één actie:** elk alarm krijgt een runbook: wat controleer je, wie bel je, wanneer sluit je.
3. **Eigenaar en ernst:** geef elk alarm een eigenaar en niveau (zie de ernstmatrix).
4. **Kies drempels en tijdvensters:** bijvoorbeeld "meer dan 10 mislukte aanmeldingen van één bron binnen 5 minuten", niet elke losse mislukking.
5. **Tune:** verwerk uitzonderingen (scanners, beheerhandelingen) en bekijk valse positieven periodiek.
6. **Test:** laat een regel af en toe met een veilige testgebeurtenis afgaan.

## Voorbeelden van gebeurtenissen die aandacht verdienen (Windows)

| Event | Betekenis | Opmerking |
| --- | --- | --- |
| 1102 (Security) | Auditlogboek is gewist | Vrijwel altijd onderzoeken |
| 104 (System) | Een logboek is gewist | Idem |
| 4720 | Gebruikersaccount aangemaakt | Past het bij een aanvraag? |
| 4728, 4732, 4756 | Lid toegevoegd aan beveiligingsgroep (globaal, lokaal, universeel) | Let vooral op groepen met hoge rechten |
| 7045 | Nieuwe service | Zie het artikel over nieuwe services |

Controleer of het logboek de laatste 30 dagen gewist is:

```powershell safe admin
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=1102; StartTime=(Get-Date).AddDays(-30)} -ErrorAction SilentlyContinue |
  Select-Object TimeCreated, Message
```

## Veelvoorkomende fouten

- Honderden alarmen zonder prioriteit; analisten stompen af.
- Een regel zonder uitleg wat te doen.
- Alarmen die alleen op het moment van schrijven kloppen en nooit worden bijgewerkt.
- Detectie bouwen zonder te weten of de logbron volledig binnenkomt.

## Controle achteraf

1. Elk alarm heeft eigenaar, ernst, runbook en laatste testdatum.
2. Het percentage valse positieven per regel wordt gemeten.
3. Dode regels (nooit afgegaan en niet getest) zijn opgeruimd of getest.

> [!TIP] Begin met weinig regels van hoge kwaliteit en breid uit op basis van incidenten en reviews.

---
id: dr-test-sjabloon-oefening
title: Disaster recovery-test: draaiboek en resultaatsjabloon
category: security
subcategory: Detectie en respons
description: Een DR-oefening plannen, uitvoeren en vastleggen, met gemeten hersteltijd tegen de afgesproken RTO en RPO en een sjabloon voor de uitkomsten.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Disaster recovery, Business continuity]
tags: [DR test, disaster recovery test, hersteltest, failover, RTO, RPO, oefening, draaiboek, testplan, continuiteit, DR-oefening, gemeten hersteltijd]
wp: [P2-K2-W2, P2-K2-W1]
related: [disaster-recovery-plan-bcp-sjabloon, business-impactanalyse-bia, backup-testen-hersteltest-draaiboek, incidentrespons-tabletop-oefening]
status: general
source: NIST SP 800-34 (Contingency Planning Guide) | https://csrc.nist.gov/ | unverified | niet live gecontroleerd
---

## Doel

Een DR-plan dat nooit is getest is een aanname. Met een oefening toon je aan dat herstel binnen de afgesproken RTO (maximale hersteltijd) en RPO (maximaal acceptabel dataverlies) lukt, en vind je gaten voor een echte ramp.

## Verschil met aanpalende oefeningen

- Hersteltest van back-ups: één systeem of dataset terugzetten (zie het back-upartikel).
- Tabletop: bespreking aan tafel, zonder techniek.
- DR-test: daadwerkelijk een dienst herstellen of overschakelen in een afgesproken scenario.

## Voorbereiding

1. Kies een scenario (bijvoorbeeld: hoofdlocatie onbereikbaar, of database versleuteld).
2. Bepaal scope, doel (welke RTO/RPO toets je), tijdstip en afbreekcriteria.
3. Informeer betrokkenen en eigenaren; plan buiten kritieke piekmomenten.
4. Zorg voor een omgeving die productie niet raakt (geisoleerd netwerk of testomgeving).
5. Wijs een notulist aan die tijden vastlegt.

## Uitvoering

Volg het DR-plan stap voor stap, ook als het onhandig is; noteer wat afwijkt, wat ontbreekt en wat langer duurt dan gedacht.

## Resultaatsjabloon

```text safe
DR-TEST  -  <naam dienst>  -  <datum>
Scenario:
Doel (RTO / RPO):
Start (tijd):  Dienst bruikbaar (tijd):  Gemeten hersteltijd:
Gebruikte back-up / datum (gemeten dataverlies):
Werkte het volgens plan?  ja / deels / nee
Knelpunten en ontbrekende gegevens (wachtwoorden, licenties, documentatie):
Controle van herstelde dienst (door wie, hoe):
Acties:  actie | eigenaar | einddatum
Conclusie: RTO gehaald ja/nee, RPO gehaald ja/nee
```

## Veelvoorkomende fouten

- Alleen de techniek testen en de afhankelijkheden vergeten (DNS, identiteit, netwerk, licenties).
- Het DR-plan staat op het systeem dat je moet herstellen.
- Geen opvolging van de acties.

## Controle achteraf

1. De gemeten tijden zijn vergeleken met RTO en RPO.
2. Het plan is bijgewerkt en de acties zijn ingepland.
3. De volgende test staat in de planning.

> [!WAARSCHUWING] Voer een DR-test nooit uit op productiegegevens zonder duidelijke afbreekcriteria en terugvalplan. Bij overschakelen kunnen gegevens verloren gaan of dubbel worden verwerkt.

---
id: wireshark-incidentanalyse-eigen-netwerk
title: Wireshark en tshark bij incidentanalyse op een eigen netwerk
category: security
subcategory: Detectie en respons
description: Een opname van verkeer uit je eigen omgeving analyseren om verdachte verbindingen, DNS-vragen en grote uitgaande overdrachten te vinden, met Wireshark-filters en tshark.
kind: procedure
platform: Windows, Linux, macOS
difficulty: gevorderd
tech: [Wireshark, tshark, Netwerk]
tags: [wireshark, tshark, pcap, packet capture, incidentanalyse, dns, uitgaand verkeer, conversations, c2, beaconing, display filter, netwerkforensics, dumpcap]
wp: [P2-K2-W2]
related: [wireshark-tcpdump-filters, wireshark-oefeningen-dns-dhcp-tcp, verdachte-processen-netwerkverbindingen, bewijs-veiligstellen-forensisch]
rights: Verkeer opnemen vereist op de meeste systemen verhoogde rechten
status: practice
source: Wireshark documentatie | https://www.wireshark.org/docs/ | unverified | niet live gecontroleerd
---

## Doel

Een netwerkopname laat zien wat een systeem werkelijk verstuurt en ontvangt. Bij een incident gebruik je dat om verdachte bestemmingen, DNS-patronen en gegevensuitstroom te vinden.

> [!GEVAAR] Neem alleen verkeer op in netwerken waarvan je eigenaar bent of waarvoor je schriftelijke toestemming hebt. Een opname bevat vaak persoonsgegevens en soms wachtwoorden of sessiegegevens. Beperk toegang tot het bestand en bewaar het niet langer dan nodig.

## Wanneer gebruik je dit?

- Een systeem toont verdacht uitgaand verkeer en je wilt weten naar wie.
- Je wilt een DNS-patroon of terugkerende verbinding (beaconing) bevestigen.

## Commando's

Een opname maken van een interface in je eigen netwerk, bijvoorbeeld 10 minuten (de interfacenaam kan verschillen):

```bash change admin
sudo tshark -i eth0 -a duration:600 -w /srv/dossier/incident-0412.pcapng
```

Gesprekken in een bestaande opname samenvatten (leest alleen):

```bash safe
tshark -r incident-0412.pcapng -q -z conv,tcp
```

Alle opgevraagde DNS-namen met bron:

```bash safe
tshark -r incident-0412.pcapng -Y "dns.flags.response == 0" -T fields -e ip.src -e dns.qry.name | sort | uniq -c | sort -rn | head -20
```

Nuttige weergavefilters in Wireshark:

```text safe
ip.addr == 192.168.20.37
dns && !(dns.flags.response == 1)
tcp.flags.syn == 1 && tcp.flags.ack == 0
http.request
tls.handshake.type == 1
```

## Beoordeling

- Eén intern systeem dat regelmatig (bijvoorbeeld elke 60 seconden) naar hetzelfde extern adres verbindt: mogelijk beaconing.
- Veel DNS-vragen met lange, willekeurige namen naar één domein: mogelijk DNS-tunneling.
- Grote hoeveelheden uitgaande data naar een onbekend adres: mogelijk exfiltratie.
- Versleuteld verkeer (TLS) laat de inhoud niet zien, wel bestemming, grootte en timing.

## Veelvoorkomende fouten

- Opnemen op de verkeerde interface of op een plek waar het verkeer niet langskomt (switchpoort zonder spiegeling).
- Een opname zonder tijdstip of context bewaren, waardoor hij later niet te koppelen is.
- Het bestand op een gedeelde map zetten.

## Controle achteraf

1. Het bestand heeft naam, tijdstip, interface, opnameplek en hash in het dossier.
2. Bevindingen (IP's, domeinen) zijn vastgelegd als IOC.
3. De opname is beveiligd opgeslagen en wordt na de bewaartermijn verwijderd.

---
id: incident-afsluiting-checklist
title: Checklist voor het afsluiten van een incident
category: security
subcategory: Detectie en respons
description: Een controlelijst om een incident pas te sluiten als herstel, bewijs, meldingen, communicatie en verbeteracties vastliggen.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Incident response]
tags: [afsluiting, checklist, incident sluiten, closure, herstel verificatie, wachtwoorden, bewijs, meldingen, verbeteracties, opruimen, nazorg, incident checklist]
wp: [P2-K2-W2, P2-K2-W1]
related: [incidentrespons-fasen, post-incident-review-blameless-sjabloon, incident-timeline-sjabloon, datalek-melden-ap-72-uur-procedure]
status: general
source: NIST SP 800-61 (Computer Security Incident Handling Guide) | https://csrc.nist.gov/ | unverified | niet live gecontroleerd
---

## Doel

Een incident is pas klaar als de oorzaak is weggenomen, de dienst veilig werkt en de lessen zijn vastgelegd. Deze lijst voorkomt dat je te vroeg sluit.

## Checklist

**Herstel**
- [ ] De oorzaak is vastgesteld of bewust als onbekend vastgelegd.
- [ ] Alle geraakte systemen zijn schoon hersteld of herbouwd.
- [ ] Gecompromitteerde accounts zijn hersteld: wachtwoorden en sessies vernieuwd, MFA gecontroleerd.
- [ ] Gelekte sleutels, tokens en certificaten zijn vervangen.
- [ ] De tegenmaatregelen zijn getest (geen nieuwe persistentie, geen verdacht verkeer).

**Bewaking**
- [ ] Er is extra monitoring voor een afgesproken periode (bijvoorbeeld 30 dagen).
- [ ] IOC's staan in detectie- en blokkeerlijsten met vervaldatum.

**Bewijs en dossier**
- [ ] Bewijs en logs zijn veiliggesteld met hash en bewaarlocatie.
- [ ] De tijdlijn is compleet.
- [ ] Het dossier bevat intake, acties, besluiten en communicatie.

**Melding en communicatie**
- [ ] Meldplichten zijn beoordeeld en vastgelegd (zie het datalekartikel).
- [ ] Betrokkenen, management en leveranciers zijn geinformeerd over de afsluiting.

**Leren**
- [ ] De review is ingepland of uitgevoerd.
- [ ] Verbeteracties hebben eigenaar en einddatum.
- [ ] Procedures, detectie en training zijn waar nodig aangepast.

## Veelvoorkomende fouten

- Sluiten zodra de dienst weer werkt, zonder oorzaak of persistentie te controleren.
- Gebruikers niet laten weten dat het voorbij is.
- Bewijs op het geraakte systeem laten staan en dan herbouwen.

## Controle achteraf

1. Een tweede persoon heeft de lijst doorgenomen voor sluiting.
2. Na de bewakingsperiode is gecontroleerd dat er geen nieuwe verdachte activiteit was.

---
id: ransomware-herstelvolgorde-wederopbouw
title: Ransomware: herstelvolgorde en wederopbouw na indamming
category: security
subcategory: Detectie en respons
description: In welke volgorde je na een ransomware-incident herstelt (identiteit, kerndiensten, data, clients), hoe je schone back-ups kiest en hoe je herinfectie voorkomt.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Incident response, Back-up, Active Directory]
tags: [ransomware herstel, herstelvolgorde, wederopbouw, schone back-up, herinfectie, recovery order, clean room, domeincontroller herstel, niet betalen, losgeld, business continuity, prioriteit herstel]
wp: [P2-K2-W2, P2-K2-W1]
related: [malware-ransomware-incident-procedure, back-ups-beschermen-tegen-ransomware, backup-testen-hersteltest-draaiboek, disaster-recovery-plan-bcp-sjabloon]
status: general
source: NCSC - Ransomware | https://www.ncsc.nl/ | unverified | niet live gecontroleerd
---

## Doel

Na indamming (zie de ransomware-responsprocedure) begint het herstel. De volgorde bepaalt of je veilig terugkomt of opnieuw geraakt wordt. Dit artikel gaat over die volgorde en de voorwaarden, niet over de indamming zelf.

## Voorwaarden voor je begint

1. De aanvalsroute is bekend of de toegang van de aanvaller is aantoonbaar afgesneden (accounts, VPN, externe toegang).
2. Je hebt een schone, geteste back-up vastgesteld: gemaakt **voor** het moment van eerste compromittering. Zoek dat moment in de tijdlijn.
3. Het herstel gebeurt in een geisoleerd netwerk waar de aanvaller niet bij kan.
4. Bewijs is veiliggesteld voordat je systemen overschrijft.

## Herstelvolgorde (typisch)

1. **Identiteit:** controleer en herstel de domeincontrollers en de identiteitsvoorziening. Verander beheerderswachtwoorden en sleutels, ook die van serviceaccounts. Zonder schone identiteit herstel je niets veilig.
2. **Netwerk- en kerndiensten:** DNS, DHCP, certificaatdiensten, beheeromgeving.
3. **Back-upsysteem en logging:** zorg dat back-up en bewaking weer werken en zelf niet besmet zijn.
4. **Bedrijfskritische toepassingen en data** in volgorde van de BIA (kritiek eerst).
5. **Clients en overige systemen.** Geraakte clients bij voorkeur herinstalleren, niet opschonen.
6. **Verbindingen met de buitenwereld** pas heropenen na controle.

## Per systeem

- Herbouw vanaf een schone bron of gouden image; zet daarna gegevens terug.
- Scan teruggezette gegevens op malware voordat je ze koppelt aan het netwerk.
- Pas patches en hardening toe voordat een systeem terug het netwerk op gaat.

## Over losgeld

Beleid is meestal om niet te betalen; betalen garandeert geen herstel, financiert criminelen en kan juridische gevolgen hebben. De beslissing ligt bij directie, met advies van juridisch, de verzekeraar en de autoriteiten. Neem dit besluit niet in de techniek. Sommige versleutelde bestanden zijn soms te ontsleutelen met openbare hulpmiddelen; informeer je via betrouwbare bronnen van de politie of het NCSC.

## Veelvoorkomende fouten

- Herstellen vanaf een back-up die al besmet was.
- Domeinwachtwoorden niet vernieuwen waardoor de aanvaller terugkomt.
- Alles tegelijk online brengen.
- Herstel zonder tijdlijn en zonder monitoring.

## Controle achteraf

1. Het herstelde netwerk wordt extra bewaakt voor een afgesproken periode.
2. Er zijn geen onverklaarde accounts, taken of services meer (zie de persistentiecontroles).
3. De les uit de review is verwerkt (back-upbeveiliging, segmentatie, MFA).

> [!WAARSCHUWING] Herstel nooit rechtstreeks in het productienetwerk zolang de toegang van de aanvaller niet is afgesloten. Dan versleutelt hij opnieuw.

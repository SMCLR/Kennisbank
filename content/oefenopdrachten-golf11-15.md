---
id: oefen-win-batterijrapport
title: Oefenopdracht: Een batterijrapport maken met powercfg en de accuconditie beoordelen
category: oefenopdrachten
subcategory: hardware
description: Maak een batterijrapport en vergelijk ontwerpcapaciteit en volledige laadcapaciteit om slijtage te beoordelen.
kind: template
platform: Windows met PowerShell
difficulty: beginner
tech: [Windows, powercfg]
tags: [oefenopdracht, powercfg, batterij, laptop, accu, hardware]
wp: [B1-K1-W2]
status: general
source: Microsoft documentatie | https://learn.microsoft.com/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert met een ingebouwd hulpmiddel vaststellen hoe versleten de accu van een laptop is, zodat je een onderbouwd advies kunt geven over vervanging.

## Voorbereiding

Je hebt een Windows-laptop met een accu nodig. Op een desktop of een VM bestaat geen batterijrapport. Maak een map `C:\Temp` aan als die nog niet bestaat.

## Opdracht

1. Open PowerShell en maak een batterijrapport in `C:\Temp`.
2. Open het HTML-bestand in een browser.
3. Zoek in het blok met installed batteries de waarden voor design capacity en full charge capacity.
4. Bereken de resterende capaciteit als percentage: full charge capacity gedeeld door design capacity, maal 100.
5. Noteer het aantal laadcycli als het rapport dat toont.
6. Geef een advies: vervangen, in de gaten houden of geen actie.

## Voorbeeldcommando's

```powershell change
New-Item -ItemType Directory -Path C:\Temp -Force
powercfg /batteryreport /output "C:\Temp\battery-report.html"
```

```powershell safe
Start-Process "C:\Temp\battery-report.html"
```

## Beoordeling

| Resterende capaciteit | Advies |
|---|---|
| 80% of meer | Geen actie |
| 60 tot 80% | In de gaten houden |
| Onder 60% | Vervanging overwegen |

Dit zijn vuistregels; een fabrikant kan andere grenzen hanteren.

## Controle achteraf

- Het bestand `C:\Temp\battery-report.html` bestaat en opent in een browser.
- Je hebt design capacity, full charge capacity en het percentage genoteerd.
- Je kunt uitleggen waarom een lagere volledige laadcapaciteit de gebruiksduur verkort.
- Je advies is gebaseerd op de gemeten waarden, niet op een gevoel.

---
id: oefen-win-bestandsgeschiedenis
title: Oefenopdracht: Bestandsgeschiedenis instellen en een eerdere versie van een bestand terugzetten
category: oefenopdrachten
subcategory: back-up
description: Stel een client-back-up van persoonlijke mappen in en oefen het terugzetten van een eerdere versie.
kind: template
platform: Windows 10 of 11
difficulty: beginner
tech: [Windows, Bestandsgeschiedenis]
tags: [oefenopdracht, bestandsgeschiedenis, back-up, herstel, versies, client]
wp: [B1-K1-W3]
status: general
source: Microsoft documentatie | https://learn.microsoft.com/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een eenvoudige back-up van persoonlijke bestanden op een client in te stellen en een eerdere versie van een bestand terug te halen.

## Voorbereiding

Je hebt een Windows-client nodig en een tweede schijf, een USB-schijf of een netwerkmap als doel. Het doel mag niet dezelfde schijf zijn als de bronmap. Maak in je map Documenten een tekstbestand `rapport.txt` met een regel tekst.

## Opdracht

1. Open het Configuratiescherm en ga naar Bestandsgeschiedenis.
2. Kies de back-upschijf en schakel Bestandsgeschiedenis in.
3. Voer de eerste back-up uit en wacht tot die klaar is.
4. Wijzig `rapport.txt`: voeg een tweede regel toe en sla op.
5. Start opnieuw een back-up.
6. Verwijder de tweede regel en sla op.
7. Haal via Persoonlijke bestanden herstellen de eerste versie terug.

## Opmerking

Bestandsgeschiedenis maakt kopieën van mappen in je gebruikersprofiel, zoals Documenten en Afbeeldingen. Het is geen volledige systeemback-up. Een kapotte schijf of een herinstallatie van Windows herstel je er niet mee.

## Voorbeeldcommando

Controleer met PowerShell of het back-upbestand op het doel staat.

```powershell safe
Get-ChildItem -Path "D:\FileHistory" -Recurse -Filter "rapport*" | Select-Object FullName, LastWriteTime
```

Vervang `D:\FileHistory` door het pad van jouw back-updoel.

## Controle achteraf

- Op het doel staan twee versies van `rapport.txt` met verschillende tijdstempels.
- Na het terugzetten bevat `rapport.txt` weer de eerste versie.
- Je kunt uitleggen waarom het doel niet dezelfde schijf mag zijn als de bron.
- Je kunt twee dingen noemen die Bestandsgeschiedenis niet beschermt.

---
id: oefen-win-entra-join-status
title: Oefenopdracht: De Entra ID-koppeling van een apparaat controleren met dsregcmd
category: oefenopdrachten
subcategory: apparaatbeheer
description: Lees de uitvoer van dsregcmd /status om de join-status van een apparaat te bepalen.
kind: template
platform: Windows 10 of 11
difficulty: gemiddeld
tech: [Windows, Entra ID, dsregcmd]
tags: [oefenopdracht, dsregcmd, entra-id, join, hybrid, apparaatbeheer]
wp: [B1-K2-W1]
status: general
source: Microsoft documentatie | https://learn.microsoft.com/entra/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert aan de uitvoer van `dsregcmd /status` zien of een apparaat is gekoppeld aan Entra ID, aan een lokaal domein of aan allebei.

## Voorbereiding

Je hebt een Windows-apparaat nodig dat zo mogelijk is gekoppeld aan Entra ID. Een ongekoppeld apparaat is ook bruikbaar: dan oefen je het herkennen van de status NO.

## Opdracht

1. Open een opdrachtprompt of PowerShell zonder verhoogde rechten.
2. Voer `dsregcmd /status` uit en lees de uitvoer.
3. Bekijk in het blok Device State de velden AzureAdJoined en DomainJoined.
4. Bepaal het type koppeling met de tabel hieronder.
5. Zoek in het blok SSO State of het veld AzureAdPrt de waarde YES heeft.
6. Zoek in het blok Tenant Details de naam van de tenant.

## Voorbeeldcommando's

```powershell safe
dsregcmd /status
dsregcmd /status | Select-String "AzureAdJoined|DomainJoined|AzureAdPrt|TenantName"
```

## Interpretatie

| AzureAdJoined | DomainJoined | Betekenis |
|---|---|---|
| YES | NO | Alleen gekoppeld aan Entra ID |
| YES | YES | Hybride gekoppeld |
| NO | YES | Alleen lokaal domein |
| NO | NO | Niet gekoppeld, hooguit geregistreerd |

AzureAdPrt met waarde NO bij een gekoppeld apparaat wijst vaak op een aanmeldprobleem; de oorzaak zoek je in het onderdeel diagnostische gegevens van de uitvoer.

## Controle achteraf

- Je hebt de waarden van AzureAdJoined, DomainJoined en AzureAdPrt genoteerd.
- Je hebt het koppelingstype bepaald met de tabel.
- Je kunt in een zin uitleggen wat een hybride koppeling is.
- Je hebt de uitvoer alleen gelezen en niets gewijzigd.

---
id: oefen-win-sandbox
title: Oefenopdracht: Onbekende software veilig testen in Windows Sandbox
category: oefenopdrachten
subcategory: beveiliging
description: Probeer software uit in een wegwerpomgeving zonder het hostsysteem te raken.
kind: template
platform: Windows 10 of 11 Pro, Enterprise of Education
difficulty: gemiddeld
tech: [Windows Sandbox, PowerShell]
tags: [oefenopdracht, sandbox, beveiliging, isolatie, software, wsb]
wp: [B1-K3-W1]
status: general
source: Microsoft documentatie | https://learn.microsoft.com/windows/security/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert onbekende software te testen in een omgeving die bij het sluiten volledig wordt gewist.

## Voorbereiding

Windows Sandbox is niet beschikbaar op Windows Home. Virtualisatie moet zijn ingeschakeld in de firmware. Als je dit in een VM doet, moet geneste virtualisatie aan staan. Ga uit van een installatieprogramma waarvan je de herkomst wilt controleren, bijvoorbeeld een gratis hulpprogramma.

## Opdracht

1. Schakel de functie Windows Sandbox in en start de pc opnieuw op.
2. Start Windows Sandbox en kopieer het installatieprogramma naar het venster.
3. Installeer en start de software. Let op meldingen en netwerkverkeer.
4. Sluit de sandbox en bevestig dat alles wordt verwijderd.
5. Maak een configuratiebestand dat netwerk uitschakelt en een map alleen-lezen deelt.
6. Start de sandbox met dat bestand.

## Voorbeeldcommando

```powershell change
Enable-WindowsOptionalFeature -Online -FeatureName "Containers-DisposableClientVM" -All
```

Voorbeeld van een configuratiebestand `veilig.wsb`:

```text
<Configuration>
  <Networking>Disable</Networking>
  <MappedFolders>
    <MappedFolder>
      <HostFolder>C:\Downloads\test</HostFolder>
      <ReadOnly>true</ReadOnly>
    </MappedFolder>
  </MappedFolders>
</Configuration>
```

## Beperking

Een sandbox is geen garantie. Kwaadaardige software kan gericht proberen te ontsnappen. Beschouw het als extra laag, niet als vervanging van een virusscan.

## Controle achteraf

- Na het sluiten is de geïnstalleerde software verdwenen.
- In de sandbox met `veilig.wsb` is er geen internet en kun je de gedeelde map niet wijzigen.
- Je hebt het resultaat van je test genoteerd.
- Je kunt twee beperkingen van Windows Sandbox noemen.

---
id: oefen-win-gegevens-nieuwe-pc
title: Oefenopdracht: Gebruikersgegevens en instellingen overzetten naar een nieuwe pc
category: oefenopdrachten
subcategory: werkplekbeheer
description: Migreer bestanden, browsergegevens en koppelingen naar een nieuwe pc met een checklist.
kind: template
platform: Windows 10 of 11
difficulty: beginner
tech: [Windows, robocopy]
tags: [oefenopdracht, migratie, robocopy, nieuwe-pc, checklist, gebruikersprofiel]
wp: [B1-K1-W1]
status: general
source: Microsoft documentatie | https://learn.microsoft.com/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een gebruiker zonder gegevensverlies naar een nieuwe pc te verhuizen, met een vaste checklist als houvast.

## Voorbereiding

Je hebt een oude en een nieuwe Windows-pc nodig, of twee VM's. Beide zijn bereikbaar via het netwerk of via een externe schijf. Maak op de oude pc in Documenten een paar testbestanden aan.

## Opdracht

1. Maak met de gebruiker een inventaris van wat mee moet, met de checklist hieronder.
2. Kopieer de mappen Documenten, Afbeeldingen en Bureaublad naar een externe schijf.
3. Controleer in het logbestand van de kopieeractie op fouten.
4. Meld de gebruiker op de nieuwe pc aan met het eigen account. Bij een Microsoft-account of werkaccount synchroniseren veel instellingen mee.
5. Zet de bestanden terug en laat de gebruiker de uitkomst beoordelen.

## Checklist

| Onderdeel | Hoe |
|---|---|
| Bestanden | Kopieer met robocopy |
| Browser | Aanmelden met profiel of favorieten exporteren |
| E-mail | Account opnieuw toevoegen |
| Printers en netwerkschijven | Opnieuw koppelen |
| Wachtwoorden | Via de wachtwoordmanager van de gebruiker |
| Licenties | Op de oude pc deactiveren indien nodig |

## Voorbeeldcommando

```powershell change
robocopy "C:\Users\gebruiker\Documents" "E:\Migratie\Documents" /E /COPY:DAT /R:1 /W:1 /LOG:E:\Migratie\documents.log
```

Pas de paden aan op je eigen situatie. Zonder `/MIR` wist robocopy niets op het doel.

## Controle achteraf

- Het logbestand toont geen mislukte bestanden.
- Het aantal bestanden en de totale grootte op de nieuwe pc komen overeen met de bron.
- De gebruiker heeft bevestigd dat zijn werk, mail en printers werken.
- De oude pc is pas gewist nadat de gebruiker akkoord was.

---
id: oefen-win-firewallregel-powershell
title: Oefenopdracht: Een inkomende firewallregel voor één poort en subnet maken met PowerShell
category: oefenopdrachten
subcategory: firewall
description: Maak met New-NetFirewallRule een beperkte inkomende regel en test of die echt beperkt.
kind: template
platform: Windows Server of Windows 11 met PowerShell
difficulty: gemiddeld
tech: [PowerShell, Windows Firewall]
tags: [oefenopdracht, firewall, new-netfirewallrule, poort, subnet, powershell]
wp: [B1-K3-W2]
status: general
source: Microsoft documentatie | https://learn.microsoft.com/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een inkomende regel te maken die alleen één TCP-poort en één subnet toestaat, en je bewijst dat andere bronnen worden geweerd.

## Voorbereiding

Je hebt een Windows-machine als server met een luisterende dienst op TCP 8443, bijvoorbeeld een testwebserver. Je hebt twee clients: één binnen het toegestane subnet 192.168.10.0/24 en één erbuiten. PowerShell draait verhoogd.

## Opdracht

1. Controleer of er al een regel voor poort 8443 bestaat.
2. Maak de regel met een duidelijke naam, richting inkomend, protocol TCP, poort 8443 en alleen het subnet 192.168.10.0/24 als bron.
3. Laat de regel alleen gelden voor het profiel Domain.
4. Toon de regel en controleer poort- en adresfilter apart.
5. Test vanaf de client in het subnet en vanaf de client erbuiten.

## Voorbeeldcommando's

```powershell change
New-NetFirewallRule -DisplayName "Test 8443 vanuit beheersubnet" -Direction Inbound -Protocol TCP -LocalPort 8443 -RemoteAddress 192.168.10.0/24 -Action Allow -Profile Domain
```

```powershell safe
Get-NetFirewallRule -DisplayName "Test 8443*" | Get-NetFirewallPortFilter
Get-NetFirewallRule -DisplayName "Test 8443*" | Get-NetFirewallAddressFilter
Test-NetConnection -ComputerName srv01 -Port 8443
```

Voer de laatste regel op beide clients uit. Een regel met Allow beperkt alleen als er geen andere, bredere Allow-regel voor dezelfde poort bestaat.

## Opruimen

Verwijder de regel na de test. Dit verwijdert de regel direct.

```powershell danger
Remove-NetFirewallRule -DisplayName "Test 8443 vanuit beheersubnet"
```

## Controle achteraf

- De adresfilter toont 192.168.10.0/24 en de poortfilter toont 8443.
- De client in het subnet meldt TcpTestSucceeded True.
- De client buiten het subnet meldt False.
- Je hebt gecontroleerd dat er geen andere regel de poort breder openzet.

---
id: oefen-wsrv-pso
title: Oefenopdracht: Een strenger wachtwoordbeleid voor beheerders instellen met een PSO
category: oefenopdrachten
subcategory: active directory
description: Koppel een fine-grained password policy aan een beheerdersgroep en controleer het resulterende beleid.
kind: template
platform: Windows Server met Active Directory
difficulty: gevorderd
tech: [Active Directory, PowerShell]
tags: [oefenopdracht, pso, wachtwoordbeleid, active-directory, fine-grained, beheerders]
wp: [B1-K3-W1]
status: general
source: Microsoft documentatie | https://learn.microsoft.com/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert beheerders een strenger wachtwoordbeleid te geven dan gewone gebruikers, zonder het domeinbrede beleid te wijzigen.

## Voorbereiding

Je hebt een testdomein met een domeincontroller en de module ActiveDirectory. Maak een globale beveiligingsgroep `Beheerders-Test` met een testgebruiker `adm.jansen`. Een PSO kun je alleen koppelen aan gebruikers en globale beveiligingsgroepen, niet aan een OU.

## Opdracht

1. Bekijk het huidige domeinbeleid voor wachtwoorden.
2. Maak een PSO met onder andere minimaal 16 tekens, geschiedenis van 24 wachtwoorden, maximumleeftijd van 60 dagen en blokkering na 5 pogingen.
3. Koppel de PSO aan de groep `Beheerders-Test`.
4. Controleer welk beleid voor `adm.jansen` geldt.
5. Probeer een kort wachtwoord in te stellen en noteer de foutmelding.

## Voorbeeldcommando's

```powershell change
New-ADFineGrainedPasswordPolicy -Name "PSO-Beheerders" -Precedence 10 -MinPasswordLength 16 -PasswordHistoryCount 24 -ComplexityEnabled $true -MaxPasswordAge "60.00:00:00" -MinPasswordAge "1.00:00:00" -LockoutThreshold 5 -LockoutDuration "00:30:00" -LockoutObservationWindow "00:30:00" -ReversibleEncryptionEnabled $false
Add-ADFineGrainedPasswordPolicySubject -Identity "PSO-Beheerders" -Subjects "Beheerders-Test"
```

```powershell safe
Get-ADDefaultDomainPasswordPolicy
Get-ADFineGrainedPasswordPolicy -Identity "PSO-Beheerders"
Get-ADUserResultantPasswordPolicy -Identity "adm.jansen"
```

De lockoutduur mag niet korter zijn dan het observatievenster.

## Controle achteraf

- `Get-ADUserResultantPasswordPolicy` toont voor `adm.jansen` de PSO met minimale lengte 16.
- Voor een gewone gebruiker geldt nog het domeinbeleid.
- Een wachtwoord korter dan 16 tekens wordt geweigerd.
- Je kunt uitleggen wat Precedence doet als twee PSO's gelden.

---
id: oefen-wsrv-laps
title: Oefenopdracht: Windows LAPS inrichten en een lokaal beheerderswachtwoord opvragen
category: oefenopdrachten
subcategory: active directory
description: Schakel LAPS in via beleid en vraag het wachtwoord op als bevoegde beheerder.
kind: template
platform: Windows Server met Active Directory en Windows 11
difficulty: gevorderd
tech: [Windows LAPS, Active Directory, PowerShell]
tags: [oefenopdracht, laps, lokale-beheerder, wachtwoord, active-directory, groepsbeleid]
wp: [B1-K3-W2]
status: general
source: Microsoft documentatie | https://learn.microsoft.com/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert elke computer een uniek, regelmatig wisselend lokaal beheerderswachtwoord te geven dat alleen bevoegden kunnen opvragen.

## Voorbereiding

Je hebt een testdomein met een recent bijgewerkte domeincontroller en een domeinlid met Windows 11 of een bijgewerkte Windows Server. Maak een OU `Werkstations` met een testcomputer `PC01`. Voer de opdracht uit als lid van Domain Admins en test nooit eerst op productie.

## Opdracht

1. Breid het Active Directory-schema uit voor Windows LAPS.
2. Geef computers in de OU het recht om hun eigen wachtwoord op te slaan.
3. Maak een groepsbeleid op de OU en stel in dat het wachtwoord in Active Directory wordt bewaard en voor welk account.
4. Laat de client het beleid ophalen en forceer een nieuw wachtwoord.
5. Vraag het wachtwoord op en bekijk de vervaldatum. Toon het wachtwoord niet in schermafdrukken of tickets.

## Voorbeeldcommando's

Schemawijziging is permanent en geldt voor het hele forest; doe dit alleen na akkoord van de beheerder van het forest.

```powershell change
Update-LapsADSchema
Set-LapsADComputerSelfPermission -Identity "OU=Werkstations,DC=contoso,DC=local"
```

Het beleid vind je onder Computerconfiguratie, Beheersjablonen, Systeem, LAPS.

```powershell change
gpupdate /force
Reset-LapsPassword
```

Voer die twee regels uit op `PC01`.

```powershell safe
Get-LapsADPassword -Identity "PC01" -AsPlainText
```

## Controle achteraf

- Het resultaat toont een wachtwoord en een vervaldatum voor `PC01`.
- Een gewone gebruiker kan het wachtwoord niet opvragen.
- Je hebt het wachtwoord niet opgeslagen buiten het systeem.
- Je kunt uitleggen waarom een uniek wachtwoord per computer pass-the-hash en laterale beweging bemoeilijkt.

---
id: oefen-wsrv-wsus-goedkeuren
title: Oefenopdracht: Clients via groepsbeleid aan WSUS koppelen en updates goedkeuren
category: oefenopdrachten
subcategory: updatebeheer
description: Laat clients zich bij WSUS melden en keur updates per computergroep goed.
kind: template
platform: Windows Server met WSUS
difficulty: gemiddeld
tech: [WSUS, Groepsbeleid]
tags: [oefenopdracht, wsus, updates, groepsbeleid, computergroepen, goedkeuren]
wp: [B1-K3-W1]
status: general
source: Microsoft documentatie | https://learn.microsoft.com/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert clients centraal naar een eigen updateserver te verwijzen en updates eerst aan een testgroep aan te bieden.

## Voorbereiding

Je hebt een server met de rol WSUS (hier `wsus01`, standaard op poort 8530), een domein, een OU met een testclient en de synchronisatie van WSUS is uitgevoerd. Als je groepsbeleid wilt gebruiken om computers in groepen te plaatsen, zet je in WSUS de optie in op Use Group Policy or registry settings on computers.

## Opdracht

1. Maak in de WSUS-console de computergroepen `Test` en `Productie`.
2. Maak een groepsbeleid op de OU van de testclient.
3. Stel in het beleid de intranetlocatie voor Microsoft-updates in op `http://wsus01:8530`, en schakel client-side targeting in met groepsnaam `Test`.
4. Laat de client het beleid ophalen en controleer de registerwaarde.
5. Laat de client naar updates zoeken en wacht tot hij in WSUS verschijnt.
6. Keur één update goed voor de groep `Test` en niet voor `Productie`.

## Voorbeeldcommando's

Het beleid staat onder Computerconfiguratie, Beheersjablonen, Windows-onderdelen, Windows Update.

```powershell safe
gpupdate /force
reg query "HKLM\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate" /v WUServer
reg query "HKLM\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate" /v TargetGroup
```

Op de server kun je de aangemelde clients bekijken:

```powershell safe
Get-WsusComputer -All
```

## Controle achteraf

- De registerwaarde WUServer toont `http://wsus01:8530`.
- De client staat in WSUS in de groep `Test`.
- De goedgekeurde update is alleen voor `Test` goedgekeurd.
- Je kunt uitleggen waarom je updates eerst op een testgroep uitrolt.

---
id: oefen-wsrv-abe
title: Oefenopdracht: Access-based enumeration op een share inschakelen en testen
category: oefenopdrachten
subcategory: bestandsserver
description: Laat gebruikers alleen de mappen zien waarop zij rechten hebben.
kind: template
platform: Windows Server met bestandsserver
difficulty: gemiddeld
tech: [Windows Server, SMB, PowerShell]
tags: [oefenopdracht, abe, access-based-enumeration, share, ntfs, bestandsserver]
wp: [B1-K2-W2]
status: general
source: Microsoft documentatie | https://learn.microsoft.com/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert dat gebruikers in een share geen mappen hoeven te zien waartoe zij geen toegang hebben, en je test dat met twee gebruikers.

## Voorbereiding

Je hebt een bestandsserver met een share `Afdelingen` en daarin mappen `Finance` en `Techniek`. Zet NTFS-rechten zodat `gebruiker.fin` alleen in `Finance` mag en `gebruiker.tech` alleen in `Techniek`. Zorg dat de gebruikers wel de share zelf mogen lezen.

## Opdracht

1. Meld je aan als `gebruiker.fin` op een client en open `\\fs01\Afdelingen`. Noteer welke mappen je ziet.
2. Controleer op de server de huidige instelling van de share.
3. Schakel access-based enumeration in.
4. Open de share opnieuw als `gebruiker.fin` en vergelijk.
5. Herhaal de test als `gebruiker.tech`.

## Voorbeeldcommando's

```powershell safe
Get-SmbShare -Name "Afdelingen" | Select-Object Name, FolderEnumerationMode
```

```powershell change
Set-SmbShare -Name "Afdelingen" -FolderEnumerationMode AccessBased
```

In Serverbeheer vind je de instelling bij de eigenschappen van de share als Enable access-based enumeration. De waarde Unrestricted zet het gedrag weer terug.

## Let op

ABE verbergt alleen mappen; het is geen vervanging van NTFS-rechten. Wie het pad kent maar geen recht heeft, krijgt nog steeds toegang geweigerd. ABE werkt per share en kost op grote mappen wat extra verwerking.

## Controle achteraf

- Voor de wijziging zag `gebruiker.fin` beide mappen, daarna alleen `Finance`.
- `gebruiker.tech` ziet alleen `Techniek`.
- `Get-SmbShare` toont FolderEnumerationMode met de waarde AccessBased.
- Je kunt uitleggen waarom ABE geen beveiligingsmaatregel op zichzelf is.

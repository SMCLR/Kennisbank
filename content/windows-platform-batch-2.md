---
id: windows-activering-diagnose
title: Windows-activeringsfouten onderzoeken
category: windows
subcategory: Systeembeheer
description: Onderzoek een Windows-activeringsmelding door editie, account, datum/tijd, verbinding en foutcode te controleren voordat je een productsleutel wijzigt.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, activering, licenties]
tags: [windows, activering, activatie, product key, licentie, foutcode]
related: [windows-update-hotfix-wusa, windows-foutcodes-hresult-win32, m365-licenties-toewijzen, oplossing-documenteren-escaleren]
status: official
errorcodes: [0x80072F8F]
source: Microsoft Support - Get help with Windows activation errors | https://support.microsoft.com/en-us/windows/activation/get-help-with-windows-activation-errors | official | 2026-12-01
---
## Doel

Windows-activering controleert of de Windows-editie op het apparaat met een geldige digitale licentie of productsleutel wordt gebruikt. Dit diagnosepad helpt onderscheid maken tussen een tijdelijke verbindings- of datumfout, een verkeerde editie, een gewijzigde hardwareconfiguratie en een licentie die beheer nodig heeft.

## Diagnosepad

1. **Noteer de melding.** Leg de volledige fouttekst en code vast, plus Windows-editie en -versie. Gebruik `winver` om versie en build te bekijken.
2. **Controleer editie.** Ga naar **Instellingen > Systeem > Activering** en noteer de editie. Een licentie voor een andere editie activeert de huidige installatie niet automatisch.
3. **Controleer tijd en verbinding.** Controleer datum, tijd, tijdzone en internettoegang. Fout `0x80072F8F` kan samenhangen met onjuiste datum/tijd of een probleem met de verbinding naar de activeringsservice.
4. **Controleer de aanmeldcontext.** Bij een digitale licentie kan de troubleshooter vragen om het Microsoft-account dat aan de licentie is gekoppeld. Op beheerde apparaten kunnen organisatiebeleid en volumeactivering gelden; laat de gebruiker geen persoonlijke sleutel invoeren als de organisatie het apparaat beheert.
5. **Gebruik de Windows Activation troubleshooter.** In Windows 11 start je deze via **Instellingen > Systeem > Activering** of de Get Help-app volgens de actuele Microsoft-instructies.
6. **Hardwarewijziging?** Als het moederbord of een ander belangrijk onderdeel is vervangen, gebruik de troubleshooter en de account-/licentieprocedure die bij het apparaat hoort. Als de organisatie de licentie beheert, escaleer naar endpoint- of licentiebeheer.
7. **Controleer opnieuw.** Noteer of de status is gewijzigd en of de foutcode hetzelfde bleef. Een code kan na een nieuwe poging veranderen; diagnoseer de actuele code.

## Wat niet doen

- Vraag niet om een volledige productsleutel in chat of ticket.
- Voer geen willekeurige sleutel in en gebruik geen activatietools van derden.
- Verwijder geen licentie- of activatiebestanden als eerste stap.
- Schakel volumeactivatie of organisatiebeleid niet uit om één apparaat te activeren.

## Escalatiegegevens

Vermeld editie, versie/build, fouttekst en code, datum/tijd/tijdzone, of het apparaat organisatie-eigendom is, of er recente hardwarevervanging was en welke troubleshooter-stappen al zijn uitgevoerd. Laat productsleutels en accountgeheimen weg.

> [!VERIFIEER] De Windows Activation-troubleshooter en instellingen kunnen per versie en licentiemodel verschillen. Volg de actuele Microsoft-instructies en het licentiebeleid van de organisatie.

***

---
id: windows-search-index-diagnose
title: Windows Search-index en ontbrekende zoekresultaten controleren
category: windows
subcategory: Systeembeheer
description: Controleer waarom bestanden niet in Windows Search verschijnen door indexlocaties, indexeringsstatus en toegankelijke opslag te onderzoeken.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows Search, indexering, Verkenner]
tags: [windows search, zoeken, index, indexering, ontbrekende bestanden]
related: [schijf-vol-windows-diagnosepad, services-processen-beheren, systeeminformatie-drivers, windows-update-fouten-diagnosepad]
status: official
errorcodes: []
source: Microsoft Support - Search indexing in Windows | https://support.microsoft.com/en-us/windows/experience/performance-optimization/search-indexing-in-windows | official | 2026-12-01
---
## Doel

Windows Search gebruikt een lokale index om bestanden en eigenschappen sneller te vinden. Een zoekresultaat kan ontbreken als de map buiten het geïndexeerde bereik valt, de index nog wordt opgebouwd of de gebruiker geen toegang heeft tot de locatie.

## Diagnosepad

1. **Beperk de zoekvraag.** Noteer bestandsnaam, bestandstype, maplocatie en of zoeken in die map via Verkenner het bestand wel vindt.
2. **Controleer de indexeringsmodus.** Open **Instellingen > Privacy en beveiliging > Zoeken in Windows**. De modus **Klassiek** indexeert standaard vooral gebruikersmappen en het bureaublad; **Uitgebreid** kan meer locaties meenemen en meer opslag en verwerking vragen.
3. **Controleer geïndexeerde locaties.** Open **Geavanceerde indexeringsopties** en bekijk welke locaties zijn opgenomen. Voeg alleen de benodigde map toe; laat systeempaden en volledige schijven ongemoeid tenzij daar een duidelijke behoefte voor is.
4. **Controleer status en opslag.** Bekijk in Indexeringsopties of Windows meldt dat indexering is voltooid of nog items verwerkt. Controleer ook vrije schijfruimte en of de map offline, op een netwerkshare of op een niet-beschikbare schijf staat.
5. **Controleer de bestandseigenschappen.** Controleer of het bestand bestaat, de naam klopt en de gebruiker leesrechten heeft. Voor cloudbestanden kan het nodig zijn dat de map lokaal beschikbaar is; test dit zonder het bestand te verplaatsen.
6. **Herbouw alleen als de normale controles niet helpen.** Een rebuild kan tijdelijk zoekresultaten verminderen terwijl de index opnieuw wordt opgebouwd. Voer die stap alleen uit als de Microsoft-instructies of beheerbeleid dat aanbevelen.

## Verwachtingen

- Een nieuwe of uitgebreide index kan tijd nodig hebben om te verwerken.
- Bestanden op een niet-geïndexeerde locatie blijven mogelijk wel direct doorzoeken in die map.
- Indexering herstelt geen ontbrekende bestanden, toegangsrechten of offline netwerkverbindingen.

## Escalatiegegevens

Noteer Windows-versie, zoeklocatie, bestandssoort, ingestelde modus, indexeringsstatus, vrije opslagruimte en of het probleem een gebruiker, map of apparaat raakt. Voeg geen bestandsinhoud toe aan een ticket.

> [!LET OP] Uitgebreide indexering kan meer opslagruimte gebruiken en meer bestanden verwerken. Kies alleen locaties die de gebruiker nodig heeft en houd rekening met organisatiebeleid voor gegevens op het apparaat.

***

---
id: dns-dynamic-update-diagnose
title: Windows DNS dynamische registratie diagnosticeren
category: windows-server
subcategory: DNS
description: Onderzoek waarom een Windows-client- of DHCP-registratie niet in DNS verschijnt door client, zone, update-eigenaarschap en netwerkpad te controleren.
kind: troubleshooting
platform: Windows Server DNS, Windows-client en DHCP
difficulty: gevorderd
tech: [DNS, DHCP, Active Directory, PowerShell]
tags: [dns, dynamische update, A-record, PTR-record, registratie, DHCP optie 81]
related: [dns-server-zones-records, dns-aging-scavenging-beheer, dhcp-scope-beheren, dns-werkt-niet-diagnosepad, dhcp-probleem-169-254-diagnosepad]
rights: Rechten om client- en DNS-status te lezen; zone- of DHCP-configuratie wijzigen vereist gedelegeerde DNS- of DHCP-beheerrechten
status: official
errorcodes: []
source: Microsoft Learn - Troubleshooting DNS dynamic update issues | https://learn.microsoft.com/en-us/troubleshoot/windows-client/networking/troubleshooting-dns-dynamic-update-issues | official | 2026-12-01
source: Microsoft Learn - Dynamic DNS Update | https://learn.microsoft.com/en-us/windows-server/networking/dns/dynamic-update | official | 2026-12-01
---
## Doel

Dynamische DNS-registratie houdt hostrecords bij wanneer clients van adres of netwerk veranderen. Een ontbrekend of verouderd record kan ontstaan doordat de client niet registreert, DHCP namens de client probeert te registreren, de zone niet bereikbaar of niet schrijfbaar is, of de recordeigenaar geen update mag uitvoeren.

## Diagnosepad

1. **Bepaal de omvang.** Controleer of één client, één subnet, één zone of meerdere locaties zijn geraakt. Noteer hostnaam, FQDN, IP-adres, tijdstip en of A- of PTR-record ontbreekt.
2. **Controleer clientinstellingen.** Op de client controleer je de actieve netwerkadapter, DNS-server, suffix en of die verbinding DNS-registratie toestaat.

```powershell safe
Get-DnsClient | Select-Object InterfaceAlias, ConnectionSpecificSuffix, RegisterThisConnectionsAddress
Get-DnsClientGlobalSetting
```

3. **Controleer resolutie en zone.** Vraag het bestaande record en de zone op de bedoelde DNS-server op. Controleer dat de client of DHCP-server de autoritatieve schrijfbare zone kan bereiken.

```powershell safe
Resolve-DnsName -Name 'client01.contoso.nl' -Server 'DNS01.contoso.nl'
Get-DnsServerZone -ComputerName 'DNS01' -Name 'contoso.nl'
```

4. **Controleer updatebeleid en eigenaarschap.** Bij AD-geïntegreerde zones kunnen alleen toegestane principals beveiligde updates uitvoeren. Als DHCP records namens clients bijwerkt, controleer welke partij het record heeft gemaakt en of die partij nog eigenaar is.
5. **Controleer DHCP en reverse zones.** Als DHCP de registratie uitvoert, controleer de DHCP DNS-instellingen en eventuele registratiequeue/logs. Voor PTR-registratie moet de relevante reverse lookup-zone bestaan en bereikbaar zijn.
6. **Voer pas na akkoord een registratiepoging uit.** `ipconfig /registerdns` vraagt de client om registratie opnieuw te proberen. Dit wijzigt DNS-status en kan een bestaand record bijwerken; stem dit af als de naam of eigenaar onzeker is.
7. **Controleer daarna op de autoritatieve server.** Verifieer A- en PTR-records op de server die de zone host en geef replicatie/cache tijd voordat je een stale resultaat als mislukking beoordeelt.

## Veelvoorkomende oorzaken

- Een netwerkadapter registreert niet of een policy overschrijft de adapterinstelling.
- Een cache-only DNS-server beantwoordt queries, maar de client kan de autoritatieve zone niet bereiken voor updates.
- Een record is eigendom van een ander computeraccount of DHCP-serviceaccount.
- DHCP DNS-updatequeue of configuratie voorkomt verwerking.
- Een reverse lookup-zone ontbreekt terwijl PTR-registratie wordt verwacht.

> [!WAARSCHUWING] Verander niet direct DNS-update-eigenaarschap, verwijder records of zet beveiligde updates uit. Dat kan dynamische registratie van andere apparaten verstoren. Laat zone- en DHCP-beheer eerst de huidige eigenaar en updateflow vaststellen.

***

---
id: ad-gmsa-gebruik-beheren
title: Group Managed Service Account op een server gebruiken
category: windows-server
subcategory: Active Directory
description: Installeer en controleer een bestaande group Managed Service Account (gMSA) op een toegestane server voordat je die aan een Windows-service koppelt.
kind: procedure
platform: Windows Server 2016/2019/2022/2025, Active Directory Domain Services
difficulty: gevorderd
tech: [Active Directory, PowerShell, gMSA, Windows-services]
tags: [gmsa, group managed service account, service account, Active Directory, wachtwoordbeheer]
related: [ad-gebruikers-groepen-powershell, kerberos-ntlm-authenticatie-klist, service-start-niet-diagnosepad, windows-security-event-ids-4624-4625]
rights: Gedelegeerde AD-rechten voor accountbeheer en lokale beheerrechten op de doelserver
status: official
errorcodes: []
source: Microsoft Learn - Manage Group Managed Service Accounts | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/group-managed-service-accounts/group-managed-service-accounts/manage-group-managed-service-accounts?tabs=aduc | official | 2026-12-01
---
## Doel

Een gMSA laat een Windows-service onder een domeinidentiteit draaien waarbij Active Directory het wachtwoordbeheer uitvoert. Dit artikel behandelt het gebruik van een **bestaande** gMSA op een toegestane member server; het behandelt niet het ontwerpen van de KDS-root key of het aanmaken van het account.

## Voorwaarden

- De gMSA bestaat en de computer of een daarvoor bedoelde groep mag het beheerde wachtwoord ophalen.
- AD-replicatie is bijgewerkt en de server kan een domeincontroller bereiken.
- De applicatie of Windows-service ondersteunt een gMSA als service-identiteit.
- De service heeft alleen de lokale rechten en netwerkrechten die nodig zijn.

## Installeren en testen op de doelserver

Voer uit in een verhoogde PowerShell-sessie met de ActiveDirectory-module op de server die de gMSA gaat gebruiken:

```powershell change admin
Install-ADServiceAccount -Identity 'svc-app'
```

Controleer vervolgens of de host de gMSA kan gebruiken:

```powershell safe admin
Test-ADServiceAccount -Identity 'svc-app'
```

Een resultaat `True` betekent dat de test is geslaagd; `False` betekent dat de host het account niet correct kan gebruiken. Probeer niet het beheerde wachtwoord op te vragen.

## Koppelen aan de service

Gebruik de serviceconfiguratie van de applicatie of Services-console om de identiteit als `DOMEIN\svc-app$` in te stellen. Laat het wachtwoordveld leeg als de serviceconfiguratie dat vereist voor een gMSA. Pas geen account aan op meerdere services zonder de eigenaar en benodigde rechten te controleren.

Herstart alleen de betreffende service in een gepland venster en controleer daarna service-status, toepassingslogs en aanmeldgebeurtenissen. Bij uitval herstel je de vorige service-identiteit volgens het wijzigingsplan.

## Troubleshooting

- **Installatie of test faalt:** controleer accountnaam, domeinconnectiviteit, AD-replicatie en of de computeraccount/groep op de gMSA is toegestaan.
- **Service kan niet aanmelden:** controleer de exacte identiteit met `$`, service-rechten, lokale rechten en toegangsrechten op bestanden of netwerkresources.
- **Alleen één server faalt:** vergelijk de computeraccountlidmaatschappen en domeincontrollerbereikbaarheid met een server waarop de test wel slaagt.
- **Test slaagt maar applicatie faalt:** onderzoek de applicatieconfiguratie en resourcepermissies; de gMSA-test bevestigt niet dat de applicatie zelf correct werkt.

> [!WAARSCHUWING] Stel geen handmatig wachtwoord in voor een gMSA en sla geen servicegeheim op in scripts. Beperk welke computers het account mogen gebruiken en controleer rechten periodiek.

> [!VERIFIEER] De exacte serviceconfiguratie en benodigde lokale rechten verschillen per applicatie. Volg de productdocumentatie en wijzig geen rechten breder dan noodzakelijk.

***

---
id: ad-secure-channel-diagnose
title: Vertrouwensrelatie tussen Windows-computer en domein herstellen
category: windows-server
subcategory: Active Directory
description: Controleer een verbroken secure channel op een domeinlid en herstel dit pas na controle van DNS, domeincontrollerbereikbaarheid en computeraccount.
kind: troubleshooting
platform: Windows 10/11 en Windows Server domeinleden
difficulty: gevorderd
tech: [Active Directory, PowerShell, Netlogon]
tags: [secure channel, vertrouwensrelatie, domain trust, Test-ComputerSecureChannel, computeraccount]
related: [aanmelden-domeinverbinding-diagnosepad, ad-replicatie-repadmin-dcdiag, kerberos-ntlm-authenticatie-klist, dns-werkt-niet-diagnosepad]
rights: Lokale beheerder op de computer en gedelegeerde domeinreferenties voor herstel
status: official
errorcodes: []
source: Microsoft Learn - Join a computer to a domain: Repair domain trust relationship | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/join-computer-to-domain | official | 2026-12-01
source: Microsoft Learn - Test-ComputerSecureChannel | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/test-computersecurechannel?view=powershell-5.1 | official | 2026-12-01
---
## Doel

De foutmelding dat de vertrouwensrelatie tussen een computer en het domein is mislukt kan ontstaan wanneer het secure channel niet meer werkt. Controleer eerst netwerk, DNS en de computeraccountstatus. Dit herstelpad is voor **domeinleden**, niet voor domain controllers.

## Diagnose

1. Meld aan met een lokaal beheerdersaccount als domeinaanmelding niet lukt.
2. Controleer of de computer het bedrijfsnetwerk of goedgekeurde VPN bereikt en domein-DNS gebruikt.
3. Controleer of naamresolutie en tijdssynchronisatie naar behoren werken en of een domeincontroller bereikbaar is.
4. Open verhoogde PowerShell en test het secure channel:

```powershell safe admin
Test-ComputerSecureChannel -Verbose
```

De cmdlet is bedoeld voor domain member computers. Gebruik deze test niet als diagnose voor een domain controller; Microsoft waarschuwt voor foutieve resultaten op DC's.

## Herstellen

Als de test `False` oplevert en DNS/netwerk werken, kan een bevoegde beheerder het secure channel herstellen met domeinreferenties:

```powershell change admin
Test-ComputerSecureChannel -Repair -Credential (Get-Credential)
```

Voer de referenties in het beveiligde credentialvenster in; plaats geen wachtwoord in het commando of ticket. Test daarna opnieuw met `Test-ComputerSecureChannel -Verbose` en laat de gebruiker domeinaanmelding en toegang tot een domeinresource controleren.

## Als herstel niet lukt

- Controleer of het computeraccount bestaat, ingeschakeld is en niet dubbel of recent opnieuw aangemaakt is.
- Controleer of de gekozen domeincontroller bereikbaar is en AD-replicatie geen achterstand of fout meldt.
- Stop na een mislukte herstelpoging en escaleer voor een reset van het computeraccount of opnieuw toevoegen aan het domein. Die stappen kunnen lokale profielen, certificaten of beheerde toepassingen beïnvloeden.
- Als het apparaat een domain controller is, gebruik de daarvoor bedoelde Netlogon- en domeincontrollerprocedure; deze cmdlet is niet geschikt.

> [!WAARSCHUWING] Forceer geen domain unjoin/rejoin als eerste stap. Maak vooraf een wijzigings- en herstelplan en controleer lokale beheerlogin en BitLocker-hersteltoegang.

***

---
id: m365-apps-activering-diagnose
title: Microsoft 365 Apps-activering en Unlicensed Product diagnosticeren
category: servicedesk
subcategory: Microsoft 365
description: Onderzoek een Office- of Microsoft 365 Apps-activeringsmelding door account, licentie, productinstallatie en netwerkstatus veilig te controleren.
kind: troubleshooting
platform: Microsoft 365 Apps voor Windows
difficulty: beginner
tech: [Microsoft 365 Apps, Office, Microsoft Entra ID]
tags: [office, Microsoft 365 Apps, activation, Unlicensed Product, licentie, aanmelden]
related: [m365-licenties-toewijzen, email-outlook-problemen-diagnosepad, onedrive-sync-servicedesk, teams-aanmeldproblemen]
status: official
errorcodes: []
source: Microsoft Support - Unlicensed Product and activation errors in Office | https://support.microsoft.com/en-gb/microsoft-365-activation-licensing/office-install/unlicensed-product-and-activation-errors-in-office | official | 2026-12-01
---
## Doel

Als Microsoft 365 Apps niet kan activeren, kunnen apps **Unlicensed Product** tonen of functies beperken. Deze controles helpen onderscheid maken tussen aanmelden met het verkeerde account, ontbrekende licentie, installatie-/editieconflict en een tijdelijke activatieverbinding.

## Diagnosepad

1. **Noteer scope en melding.** Vraag welke Office-app, fouttekst, gebruiker en apparaat het betreft en wanneer het begon. Controleer of andere Microsoft 365-apps aanmelden.
2. **Controleer het Office-account.** Open in Word of Excel **Bestand > Account** en noteer welk werk- of schoolaccount is aangemeld. Vergelijk dit met het account waaraan de organisatie de licentie heeft toegewezen.
3. **Controleer licentiestatus via beheer.** Laat de licentiebeheerder in het Microsoft 365 Admin Center controleren of de gebruiker de juiste Apps-licentie heeft en of de toewijzing actief is. Een licentie kan provisioningtijd nodig hebben.
4. **Controleer abonnement en installatietype.** Kijk of de gebruiker nog toegang heeft tot het product en of de geïnstalleerde Office-versie bij de licentie en organisatieconfiguratie past. Verwijder geen Office-installatie voordat beheer heeft vastgesteld dat herinstallatie nodig is.
5. **Controleer verbinding en datum/tijd.** Bevestig dat het apparaat internettoegang heeft en datum/tijd correct zijn. Bij proxy, VPN of Conditional Access-blokkade kan beheer de aanmeld- en toegangslogs onderzoeken.
6. **Volg Microsofts actuele herstelstappen.** Gebruik de officiële activation troubleshooter of Office herstelstappen voor de aangetroffen fout. Test opnieuw en noteer of de melding is veranderd.

## Niet doen

- Vraag niet om wachtwoord, MFA-code of volledige productsleutel.
- Verwijder niet zomaar licenties, Office-referenties of gebruikersprofielen.
- Gebruik geen scripts van derden om activatiegegevens te wissen.
- Wijs de fout niet direct toe aan licenties als dezelfde gebruiker andere Office-apps normaal gebruikt; controleer ook apparaat- en installatiecontext.

## Escalatiegegevens

Noteer gebruiker, apparaat, Windows- en Office-versie, aangemeld werkaccount, foutmelding, resultaat in andere Microsoft 365-apps, netwerk/VPN-context en licentiecontrole door beheer. Deel geen activatie- of verificatiegeheimen.

> [!VERIFIEER] Office-menu's, licenties en activatieprocedures verschillen per Microsoft 365-plan, updatekanaal en installatietype. Gebruik voor herstel de actuele Microsoft Support-pagina.

***

---
id: teams-client-startproblemen
title: Microsoft Teams-client start niet of sluit direct af
category: servicedesk
subcategory: Applicaties en Microsoft 365
description: Onderzoek een Teams-desktopclient die een leeg venster toont, niet opent of direct sluit door clientstatus, netwerktoegang en ondersteunde Windows-versie te controleren.
kind: troubleshooting
platform: Microsoft Teams desktop voor Windows
difficulty: gemiddeld
tech: [Microsoft Teams, Windows, netwerk]
tags: [teams, start niet, leeg venster, client launch failure, netwerk, endpoint]
related: [teams-aanmeldproblemen, microsoft-teams-audio-video-diagnosepad, geen-internet-diagnosepad, logs-verzamelen-interpreteren]
status: official
errorcodes: []
source: Microsoft Learn - Resolve Teams client launch failures | https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/teams-administration/resolve-teams-client-launch-failures | official | 2026-12-01
---
## Doel

Dit diagnosepad gaat over de Teams-app die niet start of direct sluit. Aanmeldfouten en camera-/audio-/vergaderproblemen hebben eigen diagnosepaden.

## Diagnosepad

1. **Leg het symptoom vast.** Noteer of er een leeg venster verschijnt, Teams direct sluit of er een foutmelding komt. Bepaal of één gebruiker of meerdere gebruikers zijn getroffen.
2. **Controleer de omgeving.** Noteer Teams-clientversie, Windows-versie, apparaatbeheerstatus, VPN/proxy en of Teams op het web werkt. De webclient kan een vergelijking geven, maar sluit lokale clientproblemen niet uit.
3. **Controleer ondersteunde platformversie.** Als het besturingssysteem niet langer door Teams wordt ondersteund, volg het goedgekeurde Windows-update- of apparaatvervangingsproces.
4. **Controleer netwerktoegang.** Een geblokkeerde of time-out Microsoft Teams-endpoint kan starten verhinderen. Laat netwerkbeheer proxy/firewall en Teams-endpoints beoordelen; voeg niet zelf brede firewalluitzonderingen toe.
5. **Controleer Microsoft 365-beheerdiagnostiek.** Beheer kan in de Teams client health dashboard nagaan of er een Launch failure en een bijbehorende oorzaak staat, zoals endpoint timeout of script error.
6. **Herstel gericht.** Volg de oplossing voor de gemeten oorzaak: netwerkpad herstellen, client aanmelden als de diagnostiek dat vraagt of Windows naar een ondersteunde versie bijwerken. Test daarna een normale start.
7. **Escaleren als de oorzaak onduidelijk blijft.** Verzamel diagnostiek en logs alleen volgens de actuele Microsoft- en organisatieprocedure.

## Escalatiegegevens

Stuur Teams-versie, Windows-versie, foutgedrag, tijdstip/tijdzone, netwerk/VPN-status, webclientresultaat, aantal getroffen gebruikers en dashboard-inzicht mee. Neem geen tokens of sessiegegevens op.

> [!WAARSCHUWING] Verwijder Teams-mappen of herinstalleer de client niet als eerste stap. Verzamel eerst de fout en oorzaak; het verwijderen van lokale data kan diagnostiek bemoeilijken.

***

---
id: m365-service-health-triage
title: Microsoft 365-storing herkennen en doorzetten
category: servicedesk
subcategory: Microsoft 365
description: Bepaal of een Microsoft 365-probleem tenantbreed of lokaal is, controleer service health via beheer en verzamel bruikbare impactgegevens.
kind: troubleshooting
platform: Microsoft 365
difficulty: gemiddeld
tech: [Microsoft 365 Admin Center, service health, servicedesk]
tags: [Microsoft 365, service health, storing, incident, admin center, impact]
related: [email-outlook-problemen-diagnosepad, microsoft-teams-audio-video-diagnosepad, teams-aanmeldproblemen, onedrive-sync-servicedesk, oplossing-documenteren-escaleren]
status: official
errorcodes: []
source: Microsoft Learn - How to check Microsoft 365 service health | https://learn.microsoft.com/en-us/microsoft-365/enterprise/view-service-health?view=o365-worldwide | official | 2026-12-01
---
## Doel

Een Microsoft 365-klacht kan komen door een individuele account- of apparaatinstelling, netwerkpad, tenantconfiguratie of een actieve service-incident. Een gedeelde storing herken je aan vergelijkbare meldingen bij meerdere gebruikers of locaties en aan statusinformatie van Microsoft.

## Diagnosepad

1. **Bepaal impact.** Noteer welke Microsoft 365-service, gebruikers, apparaten, locaties en tijdstippen getroffen zijn. Vraag of de storing reproduceerbaar is en sinds wanneer.
2. **Vergelijk gebruikers en paden.** Controleer of een tweede gebruiker, apparaat of netwerk dezelfde fout heeft. Dit helpt lokaal versus gedeeld probleem onderscheiden; vraag gebruikers niet om herhaalde risicovolle aanmeldpogingen.
3. **Controleer Service health.** Een beheerder opent Microsoft 365 Admin Center en gaat naar **Health > Service health**. Bekijk actuele incidenten en adviezen voor de getroffen service. Niet iedere gebruiker heeft rechten om deze informatie te zien.
4. **Koppel de melding aan bestaand incident.** Als er een passend Microsoft-incident is, gebruik dan de interne communicatie- en ticketkoppeling. Noteer service, incident-ID, status en tijd van de controle.
5. **Geen passend incident?** Behandel het als een interne of gebruikersspecifieke storing en volg het passende diagnosepad voor Outlook, Teams, OneDrive, aanmelding of netwerk. Escaleer met reproduceerbare stappen.
6. **Communiceer status voorzichtig.** Meld alleen wat is bevestigd: getroffen dienst, impact, eventuele Microsoft-update en volgende terugkoppeltijd. Beloof geen oplostijd tenzij Microsoft die heeft bevestigd.
7. **Sluit af na validatie.** Controleer met een getroffen gebruiker of de dienst hersteld is en leg duur, scope, workaround en eventuele vervolgactie vast.

## Informatie voor escalatie

Vermeld getroffen dienst, aantallen/locaties, starttijd met tijdzone, fouttekst, service health-incident-ID indien aanwezig, tests met andere accounts/netwerken en eventuele workaround. Deel geen persoonlijke bestanden, wachtwoorden of MFA-geheimen.

> [!LET OP] De Service health-weergave en incidentinformatie zijn beheercontext en kunnen achterlopen op individuele symptomen. Een lege incidentlijst bewijst niet dat het probleem bij één gebruiker ligt.

> [!VERIFIEER] Admin Center-menu's en beschikbare diagnostiek kunnen veranderen. Volg de actuele Microsoft Learn-procedure en het interne incidentcommunicatiebeleid.

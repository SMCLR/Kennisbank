---
id: windows-clean-boot-diagnose
title: Windows-problemen isoleren met een schone start
category: windows
subcategory: Herstel en diagnose
description: Gebruik een schone start om te bepalen of een niet-Microsoft-service of opstartprogramma een Windows- of applicatieprobleem veroorzaakt, en herstel daarna de normale start.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, msconfig, Task Manager]
tags: [clean boot, schone start, msconfig, opstartprogramma, services]
related: [services-processen-beheren, service-start-niet-diagnosepad, trage-pc-diagnosepad, logs-verzamelen-interpreteren]
status: official
errorcodes: []
source: Microsoft Support - How to perform a clean boot in Windows | https://support.microsoft.com/en-us/windows/experience/startup-boot/how-to-perform-a-clean-boot-in-windows | official | 2026-12-01
---
## Doel

Een schone start start Windows met essentiële stuurprogramma's en services. Als een probleem dan verdwijnt, kan een achtergrondservice of opstartapp de oorzaak zijn. Een schone start is een diagnostische toestand en geen normale gebruiksconfiguratie.

## Voorbereiding

- Gebruik dit alleen als Windows normaal kan starten en je bevoegd bent instellingen voor opstarten te wijzigen.
- Noteer welke apps en services al uitgeschakeld zijn. Maak zo nodig screenshots van de huidige instellingen.
- Op beheerde of netwerkgebonden apparaten kan organisatiebeleid de procedure beperken. Raadpleeg endpointbeheer als je niet zeker weet wat je mag wijzigen.
- Plan herstarts en waarschuw de gebruiker dat sommige functies tijdelijk niet beschikbaar kunnen zijn.

## Procedure

1. Meld aan met een lokaal beheerdersaccount.
2. Open **System Configuration** door in Start naar `msconfig` te zoeken.
3. Open het tabblad **Services**, vink **Hide all Microsoft services** aan en kies pas daarna **Disable all**. Zo voorkom je dat je Microsoft-services meeschakelt.
4. Open het tabblad **Startup** en vervolgens Task Manager. Noteer de ingeschakelde opstartapps en schakel ze tijdelijk uit.
5. Herstart Windows en test alleen het probleem dat je onderzoekt.
6. Verdwijnt het probleem, schakel dan groepen services of opstartapps stapsgewijs weer in en herstart na elke wijzigingsronde. Houd bij welke groep het probleem terugbrengt.
7. Isolatie voltooid? Herstel de normale start zoals hieronder beschreven.

## Normale start herstellen

Open `msconfig`, kies op het tabblad **General** de optie **Normal startup**, en controleer daarna dat de eerder ingeschakelde services en opstartapps weer ingeschakeld zijn. Herstart Windows en bevestig dat de normale gebruikersfuncties terug zijn.

## Resultaat interpreteren

- **Probleem verdwijnt:** een tijdelijk uitgeschakelde service of app kan betrokken zijn. Schakel items gecontroleerd in om de oorzaak te vinden; laat de leverancier of beheerder de permanente oplossing bepalen.
- **Probleem blijft:** een derde-partij opstartitem is minder waarschijnlijk als oorzaak. Herstel de normale start en vervolg met het passende diagnosepad.
- **Computer start niet of netwerkbeleid blokkeert de procedure:** gebruik deze werkwijze niet verder; herstel de eerdere configuratie of escaleer.

> [!WAARSCHUWING] Een verkeerde wijziging in System Configuration kan de computer onbruikbaar maken of netwerkbeheersoftware uitschakelen. Schakel Microsoft-services niet uit en laat een computer nooit achter in een schone-starttoestand.

***

---
id: windows-systeemherstel-herstelpunt
title: Windows via Systeemherstel terugzetten naar een herstelpunt
category: windows
subcategory: Herstel en reparatie
description: Gebruik Systeemherstel om Windows-systeeminstellingen terug te zetten na een recente wijziging en controleer vooraf welke apps en drivers worden geraakt.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, System Restore, WinRE]
tags: [systeemherstel, system restore, herstelpunt, herstel, driver]
related: [windows-opstartproblemen-bcdedit-winre, sfc-dism-systeembestanden-herstellen, windows-bitlocker-herstelprompt, backup-herstelprocedure]
status: official
errorcodes: []
source: Microsoft Support - Recovery options in Windows | https://support.microsoft.com/en-us/windows/experience/backup-recovery/recovery-options-in-windows | official | 2026-12-01
---
## Doel

Systeemherstel zet systeembestanden en instellingen terug naar de toestand van een herstelpunt. Het is bedoeld voor problemen na bijvoorbeeld een driver-, update- of softwarewijziging. Persoonlijke bestanden blijven volgens Microsoft behouden, maar apps, drivers en instellingen die na het herstelpunt zijn gewijzigd kunnen worden teruggedraaid.

## Voor je begint

1. Noteer het probleem en wanneer het begon.
2. Controleer of er een herstelpunt bestaat van vóór de wijziging. Niet ieder apparaat of beheerd profiel heeft herstelpunten ingeschakeld.
3. Sla open werk op en zorg dat het apparaat op netstroom is aangesloten.
4. Controleer dat de gebruiker of beheerder BitLocker-hersteltoegang heeft; Windows kan bij herstel om de BitLocker-sleutel vragen.
5. Bespreek welke apps, drivers of updates na het gekozen punt mogelijk opnieuw geïnstalleerd moeten worden.

## Systeemherstel uitvoeren

1. Open in Windows **Configuratiescherm > Herstel > Systeemherstel openen**. Als Windows niet start, open WinRE en kies **Problemen oplossen > Geavanceerde opties > Systeemherstel**.
2. Selecteer een herstelpunt van vóór het probleem.
3. Gebruik **Scannen op programma's die worden beïnvloed** als die optie beschikbaar is; noteer de vermelde wijzigingen.
4. Controleer datum en selectie en bevestig pas nadat de gebruiker of wijzigingsverantwoordelijke akkoord is.
5. Laat het herstelproces afronden zonder de computer uit te schakelen.
6. Meld aan, controleer of het oorspronkelijke probleem weg is, en controleer Windows Update en beveiligingsstatus.

## Na herstel

Leg vast welk herstelpunt is gebruikt, welke apps/drivers zijn verwijderd of teruggedraaid, en of het probleem is opgelost. Als de storing terugkomt, behandel dan de onderliggende wijziging of applicatie; herhaal niet automatisch steeds een ouder herstelpunt.

> [!WAARSCHUWING] Systeemherstel kan systeemwijzigingen na het herstelpunt ongedaan maken en recente beveiligingsupdates verwijderen. Gebruik het niet zonder controle van impact en hersteltoegang.

> [!VERIFIEER] Beschikbaarheid en schermnamen verschillen per Windows-versie en apparaatbeleid. Volg de actuele Windows Recovery-instructies voor de betreffende build.

***

---
id: windows-file-history-herstel
title: Bestanden herstellen met Windows Bestandsgeschiedenis
category: windows
subcategory: Back-up en herstel
description: Herstel een verwijderde of overschreven persoonlijke map of bestand uit een bestaande File History-back-up zonder de huidige versie direct te vervangen.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, File History, Verkenner]
tags: [file history, bestandsgeschiedenis, bestanden herstellen, vorige versie, back-up]
related: [backup-herstelprocedure, windows-server-backup-wbadmin, robocopy-bestanden-kopieren, onedrive-sync-servicedesk]
status: official
errorcodes: []
source: Microsoft Support - Backup and restore with File History | https://support.microsoft.com/en-us/windows/experience/backup-recovery/backup-and-restore-with-file-history | official | 2026-12-01
---
## Doel

Bestandsgeschiedenis (File History) bewaart eerdere versies van persoonlijke bestanden op een geconfigureerde externe schijf of netwerklocatie. Dit artikel helpt bij herstel als die back-up al bestaat; het maakt niet automatisch een ontbrekende back-up aan.

## Controle vóór herstel

1. Vraag welk bestand of welke map ontbreekt of is gewijzigd en wanneer het voor het laatst goed was.
2. Controleer of de File History-schijf of netwerkbestemming beschikbaar is en of er back-upversies bestaan.
3. Noteer de huidige bestandsversie of kopieer die naar een tijdelijke, goedgekeurde locatie als die mogelijk nog nodig is.
4. Controleer dat je de juiste gebruikersaccount en de oorspronkelijke map bekijkt.

## Bestanden herstellen

1. Open Verkenner en ga naar de map waarin het bestand oorspronkelijk stond.
2. Klik met rechts op de map en kies **Vorige versies herstellen**. Voor een map die direct onder een schijf stond, klik je met rechts op die schijf.
3. Selecteer een eerdere versie die het gezochte bestand bevat. Open de versie om eerst inhoud en datum te controleren.
4. Gebruik waar mogelijk **Herstellen naar...** om de kopie naar een andere locatie terug te zetten en te vergelijken.
5. Als de gebruiker de gewenste versie bevestigt, herstel die naar de bedoelde locatie en controleer dat de inhoud opent.

Voor een map die onderdeel is van een bibliotheek, open de opgeslagen locatie van de map voordat je eerdere versies bekijkt.

## Als er geen versies beschikbaar zijn

- File History was mogelijk niet ingeschakeld of bevat die map niet.
- De externe schijf/netwerklocatie kan niet aangesloten zijn.
- Het bestand kan in OneDrive/SharePoint, een ander back-upsysteem of een beheerde bestandsserver staan.
- Escaleer naar back-upbeheer als het bestand bedrijfskritiek is of de gebruiker niet weet welke back-upbron van toepassing is.

> [!WAARSCHUWING] **Herstellen** kan de huidige versie vervangen en is niet automatisch ongedaan te maken. Vergelijk eerst of herstel naar een andere locatie voordat je overschrijft.

***

---
id: windows-camera-microfoon-toegang
title: Camera- en microfoontoegang in Windows controleren
category: windows
subcategory: Hardware en privacy
description: Diagnoseer een camera of microfoon die niet beschikbaar is door aansluiting, apparaatherkenning, Windows-privacyrechten en app-permissies te controleren.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, camera, microfoon, privacy]
tags: [camera, webcam, microfoon, privacy, app-permissies, audio]
related: [microsoft-teams-audio-video-diagnosepad, systeeminformatie-drivers, teams-client-startproblemen, printerproblemen-diagnosepad]
status: official
errorcodes: [0xA00F4244, 0xA00F4243, 0xA00F4288, 0x80070005]
source: Microsoft Support - Camera doesn't work in Windows | https://support.microsoft.com/en-us/windows/hardware/camera/camera-doesn-t-work-in-windows | official | 2026-12-01
source: Microsoft Support - Fix microphone problems | https://support.microsoft.com/en-us/windows/hardware/drivers/fix-microphone-problems | official | 2026-12-01
---
## Doel

Als een app geen beeld of geluid krijgt, controleer je eerst of Windows het apparaat ziet en of privacy-instellingen de toegang toestaan. De instelling kan gelden voor het hele apparaat, voor Store-apps of voor desktop-apps; browsers kunnen daarnaast een eigen toestemming per website hebben.

## Diagnosepad

1. **Bepaal de reikwijdte.** Test of het probleem in één app of in meerdere apps optreedt. Noteer de exacte foutcode.
2. **Controleer hardware.** Controleer USB-verbinding, lensdop, fysieke mute-schakelaar, headsetverbinding en of een andere app het apparaat gebruikt.
3. **Controleer apparaatdetectie.** Open Apparaatbeheer en kijk of de camera of audio-invoer verschijnt en niet is uitgeschakeld. Installeer geen driver van een niet-vertrouwde website.
4. **Controleer Windows-privacyrechten.** Open **Instellingen > Privacy en beveiliging > Camera** en/of **Microfoon**. Controleer apparaattoegang en app-toegang volgens organisatiebeleid.
5. **Controleer desktop-apps.** Als de toepassing niet in de Store-app-lijst staat, controleer de algemene instelling voor desktop-apps. Browsers vragen bovendien toestemming voor iedere website.
6. **Controleer het gekozen apparaat.** In **Instellingen > Systeem > Geluid** controleer je of de bedoelde microfoon als invoerapparaat staat geselecteerd en of de testmeter reageert.
7. **Koppel foutcode aan oorzaak.** `0xA00F4244` kan betekenen dat Windows de camera niet detecteert. `0xA00F4292` kan samenhangen met beleidsbeperkte cameratoegang. Escaleer als een organisatiepolicy de instelling beheert.
8. **Driverstappen pas daarna.** Als Windows het apparaat niet herkent, volg dan de actuele instructies van Microsoft of de hardwarefabrikant voor driverupdate/herinstallatie.

## Escalatiegegevens

Leg Windows-versie, merk/model camera of headset, appnaam, foutcode, USB/Bluetooth-status, privacy-instelling en of andere apps het apparaat kunnen gebruiken vast. Neem geen video- of audio-opnamen op in het ticket.

> [!LET OP] Windows Hello kan de camera gebruiken voor aanmelden, ook als app-toegang anders is ingesteld. De privacy-instelling voor apps is dus niet altijd gelijk aan de beschikbaarheid van de Hello-camera.

***

---
id: windows-cluster-status-nodes
title: Windows Server-failoverclusterstatus en rollen controleren
category: windows-server
subcategory: Failover Clustering
description: Controleer knooppunten, clusterrollen en resources van een bestaand Windows Server-failovercluster voordat je een failover of reparatie plant.
kind: troubleshooting
platform: Windows Server Failover Clustering
difficulty: gevorderd
tech: [Windows Server, Failover Clustering, PowerShell]
tags: [failover cluster, cluster node, cluster group, cluster resource, quorum]
rights: Clusterbeheerder of gedelegeerde beheerrechten; uitvoeren vanaf een clusterknooppunt of beheerwerkplek met Failover Cluster-tools
related: [hyperv-replica-live-migration-cluster, windows-server-storage-spaces-dedup, server-prestaties-get-counter-perfmon, backup-herstelprocedure]
status: general
errorcodes: []
source: Microsoft Learn - Validate hardware for a failover cluster | https://learn.microsoft.com/en-us/troubleshoot/windows-server/high-availability/validate-hardware-failover-cluster | official | 2026-12-01
source: Microsoft Learn - Create a failover cluster | https://learn.microsoft.com/en-us/windows-server/failover-clustering/create-failover-cluster?pivots=powershell | official | 2026-12-01
---
## Doel

Deze controle is voor een bestaand Windows Server-failovercluster. Bekijk eerst de status en impact voordat je een groep verplaatst, node pauzeert of clusterconfiguratie wijzigt.

## Alleen-lezen statuscontrole

Voer de opdrachten uit met de FailoverClusters-module op een clusterknooppunt of beheerwerkplek die de cluster kan bereiken:

```powershell safe admin
Get-ClusterNode -Cluster 'CLUSTER01'
Get-ClusterGroup -Cluster 'CLUSTER01'
Get-ClusterResource -Cluster 'CLUSTER01' |
    Select-Object Name, OwnerGroup, OwnerNode, State, ResourceType
```

Controleer welke node eigenaar is van de betrokken rol, of de resources online zijn en of meerdere services tegelijk geraakt zijn. Gebruik Failover Cluster Manager voor de bijbehorende event- en afhankelijkheidsweergave.

## Diagnosepad

1. **Bepaal impact en tijd.** Noteer welke rol, VM of applicatie faalt, sinds wanneer en op welke node.
2. **Controleer nodes en quorumstatus.** Bekijk of nodes up, paused of down zijn en of het cluster voldoende stemmen heeft om veilig te blijven draaien.
3. **Controleer resources in volgorde.** Bekijk de status van de groep, daarna de afhankelijke resources zoals netwerknaam, IP-adres, opslag of applicatieservice.
4. **Controleer recente wijzigingen.** Verzamel veranderingen aan netwerk, storage, firmware, drivers, updates of clusterconfiguratie.
5. **Beoordeel validatie zorgvuldig.** Cluster-validatietests zijn nuttig bij nieuwe configuraties en troubleshooting, maar plan tests op een productiecluster volgens Microsofts aanwijzingen en change-proces.
6. **Failover alleen gepland.** Verplaats geen rol en forceer geen quorum om een foutmelding te wissen. Laat eerst de impact op clients, storage en herstelplan beoordelen.

## Escalatiegegevens

Neem clusterversie, node-statussen, betrokken rol/resources, owner node, relevante cluster- en System-logboeken, recente wijzigingen en impact op applicaties mee. Verwijder geen clusterlogs voordat support ze heeft beoordeeld.

> [!GEVAAR] Force quorum of handmatige resourceverplaatsing kan data- of beschikbaarheidsproblemen veroorzaken wanneer de andere node nog actief is. Gebruik zulke acties uitsluitend volgens een clusterherstelplan en met de bevoegde beheerder.

***

---
id: windows-dns-zone-transfer-diagnose
title: DNS-zoneoverdracht tussen primaire en secundaire server diagnosticeren
category: windows-server
subcategory: DNS
description: Onderzoek een secundaire DNS-zone die niet laadt of achterloopt door zoneoverdracht, primaire serial, toegestane servers en netwerkbereikbaarheid te controleren.
kind: troubleshooting
platform: Windows Server DNS
difficulty: gevorderd
tech: [Windows Server, DNS, PowerShell, nslookup]
tags: [dns, zone transfer, secundaire zone, AXFR, IXFR, serial number]
rights: DNS-beheerrechten op de primaire en secundaire server
related: [dns-server-zones-records, dns-forwarders-conditional-reverse-lookup, dns-dynamic-update-diagnose, ad-replicatie-repadmin-dcdiag]
status: official
errorcodes: []
source: Microsoft Learn - Troubleshooting DNS Servers | https://learn.microsoft.com/en-us/windows-server/networking/dns/troubleshoot/troubleshoot-dns-server | official | 2026-12-01
source: Microsoft Learn - Manage DNS zones using DNS server in Windows Server | https://learn.microsoft.com/en-us/windows-server/networking/dns/manage-dns-zones | official | 2026-12-01
---
## Doel

Een secundaire zone is een read-only kopie van een primaire DNS-zone. Als die zone niet laadt of niet actueel is, controleer eerst de overdrachtsstatus en beveiligde toelating. Maak zoneoverdracht niet voor alle servers open als snelle workaround.

## Diagnosepad

1. **Bepaal welke zone en servers betrokken zijn.** Noteer primaire server, secundaire server, zonenaam en het tijdstip waarop de wijziging is gemaakt.
2. **Controleer de zone op beide servers.** Bevestig dat de secundaire zone verwijst naar de juiste primaire server en dat de zone op de primaire server de actuele record bevat.
3. **Vergelijk serial-nummers.** Controleer SOA-record op beide autoritatieve servers. Een secundaire zone met ouder serial heeft de wijziging nog niet verwerkt.
4. **Controleer toegestane overdracht.** Op de primaire zone controleer je **Zone Transfers** en of de secundaire server expliciet is toegestaan of via de toegestane lijst valt.
5. **Controleer netwerk en logs.** Controleer bereikbaarheid tussen primaire en secundaire server, DNS Server-logboeken op beide kanten en of TCP/53 volgens het netwerkbeleid beschikbaar is.
6. **Controleer de secundaire zone-status.** Bevestig dat master-serveradressen juist zijn en dat er geen DNS-serverimplementaties met incompatibele transferinstellingen betrokken zijn.
7. **Forceer alleen gecontroleerd een refresh.** Gebruik DNS Manager op de secundaire server om een zone refresh uit te voeren nadat de primaire configuratie en bereikbaarheid zijn bevestigd. Controleer daarna opnieuw het SOA-serial.

## Veelvoorkomende oorzaken

- Zone transfers staan uit of de secundaire server is niet toegestaan.
- De primaire server heeft de wijziging niet in de bedoelde zone opgeslagen.
- De secundaire server wijst naar een verkeerd primair adres.
- DNS Firewall- of netwerkbeleid blokkeert het transferverkeer.
- Een typefout in zonenaam of een niet-vergelijkbare transferinstelling vertraagt of verhindert de transfer.

> [!WAARSCHUWING] Zet zone transfers niet open naar “any server”. Beperk transfers tot de bedoelde secundaire servers en leg de wijziging vast.

***

---
id: windows-event-forwarding-operation
title: Windows Event Forwarding en collectorstatus controleren
category: windows-server
subcategory: Logging en monitoring
description: Controleer een bestaande Windows Event Forwarding-inrichting door collector, subscriptions, clientbereikbaarheid en doorgestuurde gebeurtenissen stapsgewijs te beoordelen.
kind: troubleshooting
platform: Windows 10/11 en Windows Server 2016 of nieuwer
difficulty: gevorderd
tech: [Windows Event Forwarding, Windows Event Collector, wecutil, Group Policy]
tags: [wef, windows event forwarding, wec, collector, subscriptions, forwarded events]
rights: Beheerrechten op collector en toestemming om event subscriptions en logboeken te lezen
related: [event-viewer-get-winevent-wevtutil, windows-security-event-ids-4624-4625, logbeheer-siem-concept, logs-verzamelen-interpreteren]
status: general
errorcodes: []
source: Microsoft Learn - Use Windows Event Forwarding to help with intrusion detection | https://learn.microsoft.com/en-us/windows/security/operating-system-security/device-management/use-windows-event-forwarding-to-assist-in-intrusion-detection | official | 2026-12-01
---
## Doel

Windows Event Forwarding (WEF) stuurt geselecteerde operationele of administratieve gebeurtenissen van apparaten naar een Windows Event Collector (WEC). Dit artikel controleert een bestaande inrichting; het is geen volledige security-auditconfiguratie.

## Collector controleren

Controleer op de collector welke subscriptions bestaan en de runtime-status:

```cmd safe admin
wecutil es
wecutil gr "Baseline"
```

Vervang `Baseline` door de werkelijke subscriptionnaam. Controleer daarna in Event Viewer het logboek **Forwarded Events** op nieuwe events en fouten.

## Diagnosepad

1. **Bevestig de scope.** Noteer welke clients ontbreken, welke subscription van toepassing is en sinds wanneer events niet meer binnenkomen.
2. **Controleer subscriptionstatus.** Lees de runtime-status van de subscription en zoek naar clients die ontbreken, offline zijn of fouten rapporteren.
3. **Controleer clientbeleid.** Bevestig dat de bedoelde computers de juiste GPO of configuratie ontvangen en dat de subscription query de gewenste eventkanalen selecteert.
4. **Controleer netwerk en collectorservice.** Verifieer client-collector DNS/bereikbaarheid, Windows Event Collector-service en de WinRM/WEF-configuratie volgens het organisatiebeleid.
5. **Controleer logboek- en kanaalrechten.** Sommige eventkanalen zijn niet standaard leesbaar voor de collector. Controleer dat de collectoridentiteit de juiste leesrechten heeft.
6. **Controleer capaciteit.** Beoordeel grootte en retentie van **Forwarded Events**, eventvolume en of filtering onbedoeld te breed of te smal is.
7. **Wijzig pas na vergelijking.** Verander subscriptionfilters, auditbeleid of kanaalrechten via changebeheer en test met een kleine doelgroep voordat je de wijziging breed toepast.

## Escalatiegegevens

Noteer subscriptionnaam, collector, ontbrekende clients, subscription-runtime-status, relevante WEF/WinRM-events, GPO-resultaat en tijdvenster. Deel verzamelde security-events alleen met geautoriseerde beheerders.

> [!VERIFIEER] WEF-architectuur, GPO-instellingen, eventkanalen en vereiste rechten verschillen per omgeving. Gebruik de actuele Microsoft Learn-implementatiegids voordat je auditbeleid of kanaaltoegang wijzigt.

***

---
id: wsus-client-reporting-diagnose
title: WSUS-client die geen status rapporteert diagnosticeren
category: windows-server
subcategory: Updatebeheer
description: Onderzoek waarom een Windows-client niet in WSUS rapporteert door clientconnectiviteit, toegewezen WSUS-beleid, services en serverstatus te controleren.
kind: troubleshooting
platform: Windows Server Update Services en Windows-client
difficulty: gevorderd
tech: [WSUS, Windows Update, Group Policy, IIS]
tags: [wsus, client report, statusrapport, windows update, wuauserv, GPO]
related: [wsus-installeren-configureren, wsus-groepen-goedkeuringen-gpo, windows-update-fouten-diagnosepad, windows-update-hotfix-wusa]
status: official
errorcodes: []
source: Microsoft Learn - WSUS Messages and Troubleshooting Tips | https://learn.microsoft.com/en-us/troubleshoot/windows-server/installing-updates-features-roles/wsus-messages-troubleshooting-tips | official | 2026-12-01
---
## Doel

De WSUS-console kan **Computer hasn't reported status** tonen wanneer een client geen update-status naar de WSUS-server stuurt. Onderzoek eerst clientzijde en beleid; Microsoft noemt de client vaak als oorzaak. Gebruik deze procedure om te bepalen waar de verbinding of rapportage stopt.

## Diagnosepad

1. **Bepaal of één client of een groep ontbreekt.** Noteer computernaam, laatste contactmoment, OU/GPO en of andere clients op hetzelfde subnet rapporteren.
2. **Controleer netwerkpad en WSUS-URL.** Bevestig dat de client de geconfigureerde WSUS-server kan bereiken en dat naamresolutie, proxy en netwerkbeleid correct zijn.
3. **Controleer toegewezen beleid.** Gebruik `gpresult /scope computer /r` om te controleren of de verwachte update-GPO is toegepast. Lees de effectieve WSUS-serverinstellingen zonder ze te wijzigen.
4. **Controleer Windows Update-service.** Bekijk of de clientservice actief kan worden en controleer Windows Update-logs rond de rapportagepoging.
5. **Controleer WSUS-serverstatus.** Controleer in WSUS of synchronisatie, IIS/WSUS-service en database beschikbaar zijn en of er serverbrede HTTP-fouten optreden.
6. **Vergelijk bereik.** Als alle clients van één OU of locatie ontbreken, controleer GPO, relay/proxy en firewall. Als één client ontbreekt, onderzoek die client, duplicaat computerobject of laatste imaging/clone-wijziging.
7. **Herstart of registreer pas gericht.** Gebruik client-resetprocedures alleen volgens actuele Microsoft-instructies en wijzig geen WSUS-identiteit handmatig zonder de oorzaak vast te stellen.

## Escalatiegegevens

Noteer clientnaam, OS/build, WSUS-URL, laatste contact, toepasselijke GPO, relevante Windows Update- en WSUS-events, HTTP-status en aantal getroffen clients. Neem geen ruwe registry-export met onnodige gegevens op.

> [!VERIFIEER] WSUS-status en troubleshootinggedrag kunnen verschillen per Windows-versie, IIS-configuratie en WSUS-build. Volg de actuele Microsoft Support-procedure voordat je client-ID's of serverconfiguratie reset.

***

---
id: exo-message-trace-mailflow
title: Exchange Online-berichttracering voor niet-bezorgde e-mail
category: servicedesk
subcategory: Microsoft 365
description: Gebruik Exchange Online Message Trace om vast te stellen of een bericht is ontvangen, geweigerd, vertraagd of bezorgd en bepaal welke vervolgstap past.
kind: procedure
platform: Exchange Online, Microsoft 365
difficulty: gemiddeld
tech: [Exchange Online, Exchange Admin Center, Message Trace]
tags: [exchange online, message trace, mailflow, niet ontvangen, niet bezorgd, NDR]
rights: Exchange Online-rol met minimale vereiste Message Trace-rechten; gebruik geen Global Administrator als gewone rol volstaat
related: [exchange-online-mailbox-beheer, email-outlook-problemen-diagnosepad, emailbeveiliging-spf-dkim-dmarc, oplossing-documenteren-escaleren]
status: official
errorcodes: []
source: Microsoft Learn - Message trace in the new EAC in Exchange Online | https://learn.microsoft.com/en-us/exchange/monitoring/trace-an-email-message/message-trace-modern-eac | official | 2026-12-01
source: Microsoft Learn - Message Trace FAQ in Exchange Online | https://learn.microsoft.com/en-us/exchange/monitoring/trace-an-email-message/message-trace-faq | official | 2026-12-01
---
## Doel

Message Trace laat zien wat Exchange Online met een bericht heeft gedaan: ontvangen, geweigerd, vertraagd of afgeleverd. Het is een beheerdiagnose voor werk- of schoolmailboxen in Exchange Online; het geldt niet voor persoonlijke Outlook.com-mail.

## Gegevens verzamelen

Vraag voordat je zoekt:

- afzender- en ontvangeradres;
- datum/tijd en tijdzone;
- onderwerp of Message-ID indien beschikbaar;
- of de afzender een NDR/bounce ontving;
- of het probleem één bericht, één ontvanger of een hele dienst betreft.

Gebruik alleen de minimale gegevens die nodig zijn. Berichtonderwerpen en headers kunnen vertrouwelijke informatie bevatten.

## Tracering uitvoeren

1. Open het Exchange Admin Center via `admin.exchange.microsoft.com`.
2. Ga naar **Mail flow > Message trace**.
3. Start een trace en voer afzender, ontvanger en passend tijdsvenster in. Verfijn de query als er te veel resultaten zijn.
4. Open het resultaat dat overeenkomt met de tijd en ontvanger en bekijk de trace-events en eindstatus.
5. Interpreteer de status: controleer of Exchange de mail ontving, afwees, in behandeling hield of aan de ontvanger afleverde.
6. Als de mail als afgeleverd staat maar de gebruiker hem niet ziet, vervolg met mailboxregels, Junk Email/quarantaine, inboxregels en Outlook-diagnose.
7. Als een trace een policy-, connector- of transportregel noemt, escaleer naar Exchange-beheer met het resultaat en relevante eventdetails.

## Tijdsvenster en resultaten

Berichten kunnen enkele minuten nodig hebben om in de tracegegevens te verschijnen. Oudere zoekresultaten kunnen als downloadbare rapportage worden verwerkt. Microsoft documenteert tracegegevens binnen een beperkte retentieperiode; voor berichten buiten die periode kan Message Trace geen resultaat meer opleveren.

## Veelvoorkomende vervolgstappen

- **Rejected/failed:** onderzoek NDR-code, recipientstatus, policy of connector.
- **Pending/deferred:** controleer de eventdetails en wacht op herpoging of escaleer bij aanhoudende vertraging.
- **Delivered:** controleer mailbox, regels, Junk Email en quarantaine; valideer het account en de Outlook-weergave.
- **Geen resultaat:** controleer adres, tijdzone, Message-ID, persoonlijke versus organisatie-mail en of de trace binnen de beschikbare retentie valt.

> [!LET OP] Message Trace toont serververwerking, niet noodzakelijk wat een gebruiker in Outlook ziet. Een Delivered-status betekent niet dat het bericht in de Inbox staat.

***

---
id: m365-sharepoint-bestanden-herstellen
title: Verwijderde SharePoint- en Teams-bestanden herstellen
category: servicedesk
subcategory: Applicaties en Microsoft 365
description: Herstel een verwijderd bestand uit de SharePoint-prullenbak of een eerdere OneDrive/SharePoint-versie en controleer vooraf locatie en impact.
kind: procedure
platform: SharePoint in Microsoft 365, Teams, OneDrive voor werk of school
difficulty: beginner
tech: [SharePoint, Microsoft Teams, OneDrive]
tags: [sharepoint, teams, prullenbak, bestand herstellen, version history, verwijderde bestanden]
related: [onedrive-sync-servicedesk, sharepoint-toegang-bestanden, backup-herstelprocedure, oplossing-documenteren-escaleren]
status: official
errorcodes: []
source: Microsoft Support - Restore items in the recycle bin that were deleted from SharePoint or Teams | https://support.microsoft.com/en-us/sharepoint/admin/restore-items-in-the-recycle-bin-that-were-deleted-from-sharepoint-or-teams | official | 2026-12-01
source: Microsoft Support - Restore a previous version of a file stored in OneDrive | https://support.microsoft.com/en-us/onedrive/restore-a-previous-version-of-a-file-stored-in-onedrive | official | 2026-12-01
---
## Doel

SharePoint-bestanden van Teams-kanalen staan in de SharePoint-site die bij het team hoort. Een bestand kan verwijderd zijn, overschreven zijn of nog bestaan in een andere map of versie. Stel eerst vast welke situatie geldt voordat je herstelt.

## Bestand niet gevonden?

1. Vraag de exacte team-, kanaal-, site- of OneDrive-locatie en de bestandsnaam.
2. Controleer of het bestand is verplaatst of hernoemd en of de gebruiker met het juiste werkaccount kijkt.
3. Voor een overschreven bestand: selecteer **Version history** op het item en vergelijk datum en inhoud van versies.
4. Voor een verwijderd item: open de SharePoint-site en kies **Recycle bin**. Voor een Teams-kanaal kun je via **Files > Open in SharePoint** naar de prullenbak van de juiste site.
5. Zoek op naam of verwijdermoment en controleer item en oorspronkelijke locatie voordat je herstelt.

## Herstellen

1. Selecteer alleen het bevestigde bestand of de map.
2. Kies **Restore** om het item terug te zetten naar de oorspronkelijke locatie.
3. Als een bestand met dezelfde naam daar al bestaat, controleer beide versies en de naamgeving na herstel.
4. Laat de gebruiker de herstelde inhoud openen en toegang bevestigen.
5. Als het item niet in de eerste prullenbak staat, escaleer naar site collection administrator of Microsoft 365-beheer om de tweede prullenbak of retentiebeleid te controleren.

Voor een versieherstel selecteer je de juiste versie uit **Version history**. Het terugzetten maakt die versie actueel; bewaar of vergelijk de huidige versie vooraf als die mogelijk nog nodig is.

## Als herstel niet beschikbaar is

- Het item kan buiten de prullenbakretentie vallen of door beleid/retentie worden beheerd.
- Een hele site, bibliotheek of map kan zijn verwijderd; herstel van de bovenliggende container kan nodig zijn.
- Een lokale sync-verwijdering kan ook in de Windows-prullenbak staan.
- Verwijder het item niet opnieuw en wijzig geen retentiebeleid om één herstel te forceren.

> [!WAARSCHUWING] Controleer site en oorspronkelijke locatie zorgvuldig. Herstel kan een item met dezelfde naam opleveren of de huidige versie vervangen.

> [!VERIFIEER] Retentietermijnen, beschikbare prullenbakopties en rechten hangen af van productinstellingen en tenantbeleid. Gebruik de actuele Microsoft Support-instructies en escaleer als de beheerweergave afwijkt.

***

---
id: outlook-gedeelde-mailbox-diagnose
title: Gedeelde mailbox ontbreekt of werkt niet in Outlook
category: servicedesk
subcategory: Applicaties en Microsoft 365
description: Diagnoseer waarom een gedeelde mailbox niet zichtbaar is of niet kan verzenden door mailboxrechten, Outlook-account, automapping en verzendrechten te onderscheiden.
kind: troubleshooting
platform: Outlook voor Microsoft 365, Exchange Online
difficulty: gemiddeld
tech: [Outlook, Exchange Online, shared mailbox]
tags: [gedeelde mailbox, shared mailbox, automapping, full access, send as, Outlook]
related: [exchange-online-mailbox-beheer, email-outlook-problemen-diagnosepad, m365-licenties-toewijzen, teams-aanmeldproblemen]
status: official
errorcodes: []
source: Microsoft Support - Open and use a shared mailbox in Outlook | https://support.microsoft.com/en-us/outlook/sharing/open-and-use-a-shared-mailbox-in-outlook | official | 2026-12-01
source: Microsoft Learn - Add a shared mailbox as an additional account in Outlook Desktop | https://learn.microsoft.com/en-us/microsoft-365-apps/outlook/profiles-and-accounts/add-shared-mailbox-as-additional-account | official | 2026-12-01
---
## Doel

Een gedeelde mailbox is bedoeld voor gedeeld gebruik via persoonlijke accounts met rechten. Gebruikers melden niet rechtstreeks aan met het account van de gedeelde mailbox; de beheerder hoort die directe aanmelding uitgeschakeld te houden.

## Diagnosepad

1. **Bepaal wat ontbreekt.** Is de mailbox niet zichtbaar, kunnen berichten niet worden geopend, of lukt verzenden vanuit het gedeelde adres niet?
2. **Controleer het persoonlijke account.** Bevestig dat Outlook is aangemeld met het werkaccount waaraan toegang is toegekend.
3. **Test in Outlook op het web.** Als de mailbox daar werkt maar niet in desktop-Outlook, richt de diagnose op profiel, client en automapping.
4. **Controleer rechten via beheer.** Laat Exchange-beheer controleren of de gebruiker Full Access heeft en, indien nodig, Send As of Send on behalf. Full Access en send-rechten zijn verschillende machtigingen.
5. **Wacht op recente wijzigingen.** Als rechten net zijn toegekend, sluit en herstart Outlook en wacht op verwerking voordat je toegang opnieuw configureert.
6. **Controleer automapping.** Een mailbox met Full Access kan automatisch in Outlook verschijnen. Als automapping uit staat of er veel mailboxen zijn, kan handmatig toevoegen nodig zijn.
7. **Verzendtest.** Gebruik **From** om het gedeelde adres te selecteren en controleer of de ontvanger de verwachte afzender ziet. De beheerder controleert bij foutmelding de send-permission.
8. **Escaleer client-specifiek probleem.** Als rechten en Outlook-web werken maar de desktopclient niet, noteer Outlook-versie en profielcontext en vervolg het Outlook-diagnosepad.

## Niet doen

- Meld niet direct aan met het wachtwoord van de gedeelde mailbox.
- Verwijder de mailbox uit het profiel of wijzig automapping niet voordat de rechten en huidige configuratie zijn gecontroleerd.
- Geef geen Send As-rechten als alleen lezen of Full Access nodig is.

## Escalatiegegevens

Vermeld gedeeld adres, gebruikers-UPN, Outlook-versie, web versus desktop-resultaat, welke handeling faalt, foutmelding en welke machtigingen de beheerder heeft bevestigd.

> [!VERIFIEER] Automapping, handmatig toevoegen en verzendrechten verschillen per Outlook-versie en Exchange-configuratie. Volg de actuele Microsoft-procedure voor de gebruikte client.

***

---
id: m365-email-quarantaine-diagnose
title: E-mail in Microsoft 365-quarantaine veilig beoordelen
category: servicedesk
subcategory: Microsoft 365
description: Help een gebruiker of beheerder een ontbrekend bericht in Microsoft Defender-quarantaine te vinden, de reden te controleren en alleen volgens het tenantbeleid vrij te geven.
kind: troubleshooting
platform: Exchange Online, Microsoft Defender for Office 365
difficulty: gemiddeld
tech: [Microsoft 365, Exchange Online, Microsoft Defender]
tags: [quarantaine, phishing, spam, malware, Defender for Office 365, bericht vrijgeven]
related: [email-outlook-problemen-diagnosepad, phishingincident-procedure, emailbeveiliging-spf-dkim-dmarc, exo-message-trace-mailflow]
status: official
errorcodes: []
source: Microsoft Learn - Find and release quarantined messages as a user | https://learn.microsoft.com/en-us/defender-office-365/quarantine-end-user | official | 2026-12-01
source: Microsoft Learn - Quarantined messages FAQ | https://learn.microsoft.com/en-us/defender-office-365/quarantine-faq | official | 2026-12-01
---
## Doel

Quarantaine kan een bericht vasthouden dat door spam-, phishing-, malware- of andere e-mailbeveiligingscontroles is tegengehouden. De beschikbare gebruikersacties hangen af van de reden en het quarantinebeleid. Een gebruiker kan niet elk bericht zelf vrijgeven.

## Diagnosepad

1. **Verzamel berichtgegevens.** Vraag afzender, ontvanger, onderwerp indien toegestaan, tijdstip/tijdzone en of er een NDR is ontvangen.
2. **Controleer Junk Email en regels.** Een bericht kan al zijn afgeleverd maar in Junk Email of een andere map staan. Gebruik zo nodig Message Trace om de mailflowstatus vast te stellen.
3. **Controleer quarantaine.** De gebruiker kan in het Microsoft Defender-portaal de eigen berichten bekijken als tenantbeleid dit toestaat. Een beheerder zoekt via **Email & collaboration > Review > Quarantine**.
4. **Lees de reden en details.** Controleer classificatie, afzender, URL/attachment-indicatoren en beleid. Vertrouw niet alleen op de afzendernaam of een verzoek van een collega.
5. **Kies de passende actie.** Als de gebruiker bevoegd is en het bericht aantoonbaar legitiem is, volg het goedgekeurde release- of release-aanvraagproces. Malware- en high-confidence phishingberichten kunnen niet door ontvangers zelf worden vrijgegeven; escaleer naar security.
6. **Behandel verdachte berichten als security-incident.** Laat de gebruiker geen links openen, bijlagen downloaden of MFA-informatie invoeren. Volg het phishingincidentproces.
7. **Controleer aflevering na vrijgave.** Bevestig of het bericht in Inbox of een andere map verschijnt en leg release-aanvraag/goedkeuring vast.

## Veiligheidsregels

- Geef geen allow-list- of sender-exception omdat één bericht wordt verwacht.
- Download geen bijlage uit quarantaine op een gebruikersapparaat om “even te testen”.
- Als beleid release-aanvraag vereist, laat de bevoegde beheerder het bericht beoordelen.
- Deel niet de inhoud of download van een mogelijk schadelijk bericht via onbeveiligde kanalen.

## Escalatiegegevens

Vermeld Message-ID indien beschikbaar, afzender en ontvanger, tijdzone, quarantaineclassificatie, policy/actie, gebruikersverzoek en eventuele Message Trace-status. Beperk gedeelde headers en inhoud tot wat security nodig heeft.

> [!WAARSCHUWING] Vrijgeven kan schadelijke inhoud aan de gebruiker bezorgen. Bij malware of sterke phishingindicatie laat je security de actie bepalen en volg je het interne incidentproces.

> [!VERIFIEER] Quarantaine-acties en retentieduur verschillen per detectietype en tenantbeleid. Raadpleeg de actuele Microsoft Defender-documentatie voordat je vrijgeeft of retentie uitlegt.

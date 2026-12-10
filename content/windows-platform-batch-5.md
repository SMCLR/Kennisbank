---
id: windows-server-smb-signing-diagnose
title: SMB-signing op Windows Server controleren bij shareproblemen
category: windows-server
subcategory: Fileserver
description: Controleer of vereiste SMB-signing client- of serververbindingen beïnvloedt zonder beveiligingsinstellingen te verlagen.
kind: troubleshooting
platform: Windows Server 2016+
difficulty: gevorderd
tech: [SMB, PowerShell, Windows Server]
tags: [smb, signing, fileserver]
related: [fileserver-agdlp-smbshare, net-use-systeemfouten-5-53-67-1219-1326, windows-firewall-profiel-verbinding-controleren]
status: official
source: Control SMB signing behavior | https://learn.microsoft.com/en-us/windows-server/storage/file-server/smb-signing?tabs=windows | official | 2026-12-01
---

SMB signing voegt een cryptografische handtekening toe aan SMB-berichten om integriteit en authenticiteit van verkeer te beschermen. Een client- of serverbeleid dat signing vereist kan interoperabiliteit met een apparaat of oudere NAS beïnvloeden. Schakel de eis niet uit om een foutmelding te omzeilen.

## Status inspecteren

Voer de read-only controles uit op het relevante endpoint. Clientinstellingen beschrijven uitgaand SMB-verkeer; serverinstellingen beschrijven inkomend SMB-verkeer.

```powershell safe admin
Get-SmbClientConfiguration | Format-List RequireSecuritySignature
Get-SmbServerConfiguration | Format-List RequireSecuritySignature
```

Controleer vervolgens de effectieve domein- of lokale beleidsinstellingen en bepaal of de storing alleen bij één share, client, server of niet-Microsoft appliance voorkomt. Microsoft documenteert dat het vereiste gedrag voor client en server afzonderlijk kan worden ingesteld.

## Diagnose

1. Noteer servernaam, share, Windows Server- en clientversies, fouttekst en tijdstip.
2. Controleer of DNS, netwerkroute en firewalltoegang werken voordat je signing als oorzaak aanneemt.
3. Vergelijk met een werkende client of share, maar wijzig geen beveiligingsbeleid om een A/B-test te doen.
4. Controleer SMB-client/server eventlogs en de instelling aan beide kanten.
5. Laat de eigenaar van een NAS of appliance bevestigen welke SMB-versie en signing-mogelijkheden worden ondersteund.
6. Als beleidswijziging nodig lijkt, laat security en storage owners een goedgekeurd compatibiliteitsplan maken. Test de wijziging buiten productie en documenteer scope, risico, terugval en eigenaar.

> [!WAARSCHUWING] Microsoft beschrijft het uitschakelen van de signing-eis als beleidswijziging. Dat vermindert beveiliging van SMB-verbindingen; gebruik het niet als standaardtroubleshooting.

***

---
id: windows-server-dfsr-backlog-onderzoek
title: DFS Replication-backlog meten en interpreteren
category: windows-server
subcategory: Bestandsservices
description: Meet openstaande DFS Replication-wijzigingen tussen partners en bepaal of backlog bij normale replicatielatentie past.
kind: troubleshooting
platform: Windows Server
difficulty: gevorderd
tech: [DFSR, PowerShell]
tags: [dfsr, replicatie, backlog]
related: [dfs-namespaces-en-replicatie, ad-replicatie-repadmin-dcdiag, windows-event-forwarding-operation]
status: official
source: Get-DfsrBacklog — Microsoft Learn | https://learn.microsoft.com/en-us/powershell/module/dfsr/get-dfsrbacklog?view=windowsserver2025-ps | official | 2026-12-01
---

`Get-DfsrBacklog` toont openstaande bestandsupdates tussen DFS Replication-partners. Een backlog betekent dat updates nog niet naar de doelpartner zijn gerepliceerd; volgens Microsoft is dit op zichzelf geen bewijs van een storing. Verwachte backlog hangt af van wijzigingssnelheid, netwerk en DFSR-configuratie.

## Backlog controleren

Voer de controle uit met bestaande replicatiepartnernamen en de benodigde beheerdersrechten. `-Verbose` vraagt ook om een telling van openstaande updates; de standaarduitvoer toont maximaal 100 bestanden.

```powershell safe admin
Get-DfsrBacklog -SourceComputerName FS01 -DestinationComputerName FS02 -Verbose
```

Voer de controle in beide richtingen uit als beide partners wijzigingen kunnen ontvangen. Gebruik desgewenst `-GroupName` en `-FolderName` om de scope te beperken tot een specifieke replicatiegroep en map.

## Interpretatie en vervolg

1. Noteer partner, richting, replicatiegroep, map, telling, tijdstip en of de backlog groeit of afneemt.
2. Vergelijk met een eerder meetmoment. Een korte piek na veel wijzigingen kan normaal zijn.
3. Controleer DFS Replication-events op partners en onderzoek netwerkbeschikbaarheid, vrije ruimte, stagingruimte en replicatieschema.
4. Controleer of de bron- en doelmap actief en correct geconfigureerd zijn; controleer ook of een partner offline of in onderhoud staat.
5. Escaleer aanhoudend groeiende backlog met relevante event-ID's, partnerstatus en wijzigingsvolume.

> [!LET OP] Forceer geen databaseherstel, authoritative/non-authoritative herstel of handmatige bestandskopie op basis van alleen een backlog. Die acties kunnen replicatiegeschiedenis of inhoud beïnvloeden en horen bij een gevalideerde herstelprocedure.

***

---
id: windows-server-clusternode-drain-onderhoud
title: Failoverclusternode gecontroleerd drainen voor onderhoud
category: windows-server
subcategory: Failover Clustering
description: Verplaats geclusterde rollen gecontroleerd voordat je een node onderhoud geeft en valideer de terugkeer daarna.
kind: procedure
platform: Windows Server Failover Clustering
difficulty: gevorderd
tech: [Failover Clustering, PowerShell]
tags: [cluster, onderhoud, drain]
related: [windows-cluster-status-nodes, failover-clustering-concept-quorum, windows-server-backup-wbadmin]
status: official
source: Suspend-ClusterNode — Microsoft Learn | https://learn.microsoft.com/en-us/powershell/module/failoverclusters/suspend-clusternode?view=windowsserver2025-ps | official | 2026-12-01
---

Bij gepland onderhoud kan een cluster-node worden gepauzeerd en kunnen rollen worden gedraineerd naar andere nodes. Voer dit alleen uit met een goedgekeurd onderhoudsvenster en nadat capaciteit, quorum, afhankelijkheden en applicatie-eigenaren zijn beoordeeld.

## Voorbereiden

1. Controleer clusterstatus, actieve rollen, nodebeschikbaarheid, quorum en resterende capaciteit.
2. Bevestig dat de resterende nodes de verwachte workload aankunnen en dat storage- en netwerkpaden gezond zijn.
3. Informeer service owners, controleer monitoring en leg stopcriteria en terugval vast.
4. Test eerst een preview voor de juiste cluster en node.

```powershell safe admin
Suspend-ClusterNode -Name "NODE01" -Drain -WhatIf
```

## Uitvoeren en valideren

Na goedkeuring voer je drain uit. De `-Drain`-parameter verplaatst rollen voordat de node wordt gepauzeerd. `-ForceDrain` kan rollen die niet veilig verplaatst kunnen worden stoppen; gebruik dit niet als normale onderhoudsoptie.

```powershell change admin
Suspend-ClusterNode -Name "NODE01" -Drain -Wait
```

Controleer daarna met Failover Cluster Manager of PowerShell dat de node gepauzeerd is en de rollen op gezonde nodes draaien. Voer alleen de geplande werkzaamheden uit. Als de node weer klaar is, hervat je hem volgens de changeprocedure en valideer je de clusterstatus, rollen, applicatiegezondheid en monitoring.

> [!WAARSCHUWING] Drain kan niet slagen als rollen niet kunnen verplaatsen of capaciteit/quorum onvoldoende is. Gebruik `-ForceDrain` niet om een foutieve planning te omzeilen; beoordeel eerst welke rol niet verplaatst kan worden en waarom.

***

---
id: iis-https-binding-certificaat-sni-controleren
title: IIS HTTPS-binding, hostnaam en certificaat controleren
category: windows-server
subcategory: IIS en webservices
description: Onderzoek een IIS TLS-fout door binding, hostnaam, poort, certificaat en SNI-keuze samen te controleren.
kind: troubleshooting
platform: IIS 8+
difficulty: gevorderd
tech: [IIS, HTTPS, TLS]
tags: [iis, tls, certificaat, sni]
related: [iis-website-installeren-beheren, adcs-certificaatsjablonen-autoenrollment, certificaat-ssl-fouten-diagnosepad]
status: official
source: Binding element for IIS sites — Microsoft Learn | https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/bindings/binding | official | 2026-12-01
---

Een HTTPS-site heeft een binding die protocol, IP-adres, poort en eventueel hostnaam bepaalt. Bij SNI wordt de hostnaam tijdens de TLS-handshake gebruikt om de juiste site en certificaatbinding te kiezen. Controleer daarom binding en certificaat samen; controleer ook DNS en de client die de verbinding test.

## Diagnosevolgorde

1. Noteer URL, hostnaam, poort, client, tijdstip, browserfout en of de storing alle sites of één hostnaam raakt.
2. Controleer in IIS Manager bij de site **Bindings** of protocol `https`, IP-adres, poort en hostnaam overeenkomen met de bedoelde URL.
3. Controleer of SNI aan staat wanneer meerdere HTTPS-hostnamen dezelfde IP-adres/poort-combinatie delen. Controleer dat clients SNI ondersteunen volgens de eisen van de omgeving.
4. Controleer of het bedoelde certificaat aan de binding is gekoppeld, geldig is en de juiste hostnaam bevat. Controleer of de private sleutel aanwezig is zonder deze te exporteren.
5. Controleer of het certificaat en de sitebinding recent zijn gewijzigd en of de wijziging op de juiste server is uitgevoerd.
6. Vergelijk de resultaten op alle IIS-nodes achter een load balancer; een binding die op één node ontbreekt kan intermitterende fouten veroorzaken.

## Escalatie

Verzamel bindinggegevens, certificaatonderwerp/uitgever/verloopdatum, IIS-node, URL, TLS-fouttekst en tijdstip. Deel nooit een private sleutel. Wijzigingen aan `applicationHost.config` of bindings horen bij een gecontroleerde change met terugvalplan.

> [!LET OP] Een certificaat vernieuwen lost een verkeerde hostheader, ontbrekende SNI-configuratie of DNS-fout niet op. Controleer eerst waar de handshake faalt.

***

---
id: teams-vergadering-toetreden-lobby-diagnose
title: Niet kunnen deelnemen aan een Teams-vergadering onderzoeken
category: servicedesk
subcategory: Microsoft Teams
description: Onderscheid aanmeld-, lobby-, link-, netwerk- en beleidsproblemen bij het toetreden tot een Teams-vergadering.
kind: troubleshooting
platform: Microsoft Teams
difficulty: beginner
tech: [Teams, Microsoft 365]
tags: [teams, vergadering, lobby]
related: [teams-client-startproblemen, microsoft-teams-audio-video-diagnosepad, teams-aanmeldproblemen]
status: official
source: I can't join a meeting in Microsoft Teams — Microsoft Support | https://support.microsoft.com/en-us/teams/meetings/i-can-t-join-a-meeting-in-microsoft-teams | official | 2026-12-01
---

Wanneer een gebruiker niet in een Teams-vergadering komt, bepaal eerst of die wacht op toelating, een verkeerd account gebruikt, een onjuiste link heeft of door een organisatiebeleid wordt geblokkeerd. Een lobby is op zichzelf geen technische fout.

## Diagnose

1. Noteer de vergadering, organisator, aanmeldaccount, exacte foutmelding, tijdstip en of andere deelnemers wel kunnen deelnemen.
2. Controleer datum/tijd van uitnodiging en vraag de organisator de actuele vergaderlink te bevestigen.
3. Als de gebruiker in de lobby staat, laat de gebruiker de organisator rechtstreeks bereiken. De organisator kan deelnemers in de lobby toelaten of de vergaderopties controleren.
4. Controleer of de uitnodiging is verstuurd naar het account waarmee de gebruiker is aangemeld. Sommige vergaderingen vereisen een werk- of schoolaccount; externe deelnemers kunnen e-mailverificatie nodig hebben.
5. Controleer of de vergadering online is ingesteld, niet vergrendeld is en of de gebruiker via een ondersteunde app/browser en stabiele verbinding deelneemt.
6. Bij expliciete beleidstekst escaleer je naar Teams-beheerder en organisator. De servicedesk kan een vergaderbeleid niet lokaal omzeilen.

## Ticketgegevens

Bewaar foutmelding, accounttype, client/browser en versie, linktype (zonder tokens), lobbystatus, organisator en of het probleem alleen externen of één tenant treft. Vraag geen MFA-code of volledig vergadertoken.

> [!LET OP] Meetingopties en organisatiebeleid bepalen wie kan deelnemen. Verwijzen naar een willekeurige client-reset helpt niet als de gebruiker door lobby-, account- of beleidsregels wordt tegengehouden.

***

---
id: excel-coauthoring-bestand-vergrendeld-diagnose
title: Excel-bestand vergrendeld bij gelijktijdig bewerken diagnosticeren
category: servicedesk
subcategory: Microsoft 365 Apps
description: Onderzoek waarom een Excel-werkmap alleen-lezen of vergrendeld opent tijdens gezamenlijk bewerken.
kind: troubleshooting
platform: Microsoft 365 Apps
difficulty: gemiddeld
tech: [Excel, OneDrive, SharePoint]
tags: [excel, coauthoring, vergrendeld]
related: [onedrive-sync-servicedesk, servicedesk-sharepoint-prullenbak-tweede-fase-herstel, email-outlook-problemen-diagnosepad]
status: official
source: Excel file is locked for editing — Microsoft Support | https://support.microsoft.com/en-gb/excel/excel-file-is-locked-for-editing | official | 2026-12-01
---

Een Excel-bestand kan vergrendeld zijn omdat een andere gebruiker het exclusief open heeft, een eerdere Excel-sessie niet netjes sloot, een clientversie coauthoring niet ondersteunt of het bestand op een locatie staat die de gewenste samenwerking niet ondersteunt.

## Controlepad

1. Noteer bestandslocatie, bestandsformaat, fouttekst, gebruiker en wie het bestand mogelijk open heeft.
2. Controleer of de gebruiker het bestand op een ander apparaat of in een andere Excel-sessie open heeft. Sluit de eigen sessies netjes en wacht kort op vrijgave van een server-lock.
3. Vraag andere editors of zij het bestand open hebben of hebben uitgecheckt. Verwijder geen tijdelijke lockbestanden op een gedeelde locatie zonder beheerdersevaluatie.
4. Controleer of alle editors een Excel-versie gebruiken die coauthoring ondersteunt en of het bestand op OneDrive of SharePoint in Microsoft 365 staat.
5. Controleer formaat. Microsoft noemt voor Excel coauthoring moderne formaten zoals `.xlsx`, `.xlsm` en `.xlsb`; andere formaten of niet-ondersteunde functies kunnen gedrag beperken.
6. Als sync-app wordt gebruikt, controleer dat die niet gepauzeerd is en actuele status toont. Test eventueel openen in Excel voor het web.
7. Laat de eigenaar bewerkingsrechten en check-outstatus controleren voordat een kopie wordt gemaakt.

## Veilig omgaan met conflicten

Als direct werken noodzakelijk is, maak alleen op aanwijzing van de eigenaar een kopie en beschrijf hoe wijzigingen later worden samengevoegd. Een kopie kan parallelle versies opleveren. Sla geen overschreven bestand op als herstel van de bronversie niet is afgesproken.

> [!LET OP] Coauthoring is afhankelijk van clientversie, opslaglocatie, bestandsformaat, rechten en functies. Gebruik de actuele Microsoft Support-matrix wanneer de melding niet door bovenstaande controles wordt verklaard.

***

---
id: outlook-addin-startprobleem-veilige-modus
title: Outlook-startprobleem onderzoeken met veilige modus en invoegtoepassingen
category: servicedesk
subcategory: Microsoft Outlook
description: Bepaal of een invoegtoepassing bijdraagt aan een startfout in klassiek Outlook zonder onderdelen te verwijderen.
kind: troubleshooting
platform: Klassieke Outlook voor Windows
difficulty: gemiddeld
tech: [Outlook, COM-invoegtoepassingen]
tags: [outlook, add-in, veilige-modus]
related: [email-outlook-problemen-diagnosepad, logs-verzamelen-interpreteren]
status: official
source: I can’t start Microsoft Outlook or receive the error Cannot open Outlook Window — Microsoft Support | https://support.microsoft.com/en-us/outlook/i-can-t-start-microsoft-outlook-or-receive-the-error-cannot-start-microsoft-outlook-cannot-open-the | official | 2026-12-01
---

Als klassiek Outlook niet start of crasht, kan starten in veilige modus helpen bepalen of een invoegtoepassing meespeelt. Dit is een diagnose, geen permanente herstelinstelling. De stappen hieronder gelden voor klassiek Outlook; nieuw Outlook heeft een ander extensiemodel.

## Veilige test

1. Noteer foutmelding, Outlook-versie, Windows-build, profiel en recente wijzigingen.
2. Open **Uitvoeren** met `Windows-toets + R` en voer uit:

```text safe
Outlook /safe
```

3. Als Outlook wel start, is een add-in een mogelijke oorzaak. Leg eerst de ingeschakelde COM-add-ins vast via **Bestand > Opties > Invoegtoepassingen**.
4. Schakel add-ins tijdelijk uit via het selectievakje, sluit Outlook en test normaal starten.
5. Schakel daarna één add-in tegelijk weer in en herstart Outlook om de veroorzaker te isoleren. Houd de bekende probleem-add-in uitgeschakeld tot de eigenaar een update of herstel heeft bevestigd.
6. Als Outlook niet in veilige modus start, stop deze diagnose en volg het passende profiel- of Office-herstelpad van de organisatie.

## Risicobeperking

Gebruik **Uitschakelen**, niet **Verwijderen**: verwijderen kan het add-in-onderdeel uit de installatie verwijderen en is niet nodig voor deze test. Noteer iedere gewijzigde instelling zodat de oorspronkelijke toestand kan worden hersteld.

> [!LET OP] Veilige modus kan functionaliteit zoals add-ins en bepaalde integraties uitschakelen. Gebruik die toestand alleen om te diagnosticeren en beoordeel normaal starten opnieuw.

***

---
id: sharepoint-versiegeschiedenis-bestand-terugzetten
title: Eerdere SharePoint-bestandsversie bekijken en terugzetten
category: servicedesk
subcategory: SharePoint Online
description: Herstel een eerdere bestandsversie wanneer inhoud is overschreven, nadat je de juiste bibliotheek en versie hebt bevestigd.
kind: procedure
platform: SharePoint Online
difficulty: beginner
tech: [SharePoint, versiegeschiedenis]
tags: [sharepoint, versiebeheer, bestand-herstellen]
related: [servicedesk-sharepoint-prullenbak-tweede-fase-herstel, sharepoint-toegang-bestanden, onedrive-sync-servicedesk]
status: official
source: Restore a previous version of an item or file in SharePoint — Microsoft Support | https://support.microsoft.com/en-au/sharepoint/documents-and-library/restore-a-previous-version-of-an-item-or-file-in-sharepoint?nochrome=true | official | 2026-12-01
---

SharePoint-versiegeschiedenis kan helpen een eerdere inhoudsversie terug te zetten. Controleer eerst of het probleem een wijziging in een bestaand bestand is; een verwijderd bestand vraagt om de prullenbak- of herstelprocedure.

## Een eerdere versie herstellen

1. Bevestig met de eigenaar de juiste site, bibliotheek, bestandsnaam en gewenste datum/tijd. Noteer wie sinds die versie wijzigingen heeft gedaan.
2. Open de documentbibliotheek en kies bij het bestand **… > Versiegeschiedenis**. Als de optie ontbreekt, kan versiegeschiedenis uitgeschakeld zijn of ontbreken de benodigde rechten.
3. Bekijk de datums en eventuele opmerkingen om de bedoelde versie te identificeren. Verifieer met de eigenaar voordat je verdergaat.
4. Kies bij de juiste versie **Herstellen** en bevestig alleen na goedkeuring van de eigenaar.
5. Controleer na herstel dat de actuele versie de gewenste inhoud heeft en informeer betrokken editors.

Microsoft beschrijft dat SharePoint bij terugzetten de eerdere versie als nieuwe meest recente versie toevoegt; de oudere versie wordt niet verwijderd. Dit maakt terugdraaien traceerbaar, maar voorkomt niet dat recente inhoud wordt overschreven als de verkeerde versie is gekozen.

## Escalatie

Als versiegeschiedenis ontbreekt, de gebruiker geen rechten heeft of de gewenste versie niet zichtbaar is, escaleer je naar de site-eigenaar of SharePoint-beheerder. Noteer bibliotheek, item, datum/tijd, gebruiker en gewenste hersteltoestand. Deel geen vertrouwelijke inhoud buiten de toegestane opslaglocatie.

> [!WAARSCHUWING] Herstellen wijzigt de actuele inhoud voor andere gebruikers. Bevestig de gekozen versie met de eigenaar voordat je die actie uitvoert.

***

---
id: entra-tenantlandschap-keuze-ontwerpen
title: Microsoft Entra-tenantlandschap beoordelen en ontwerpen
category: ontwerp
subcategory: Identiteitsarchitectuur
description: Beoordeel of organisatiebehoeften één of meerdere Microsoft Entra-tenants vereisen en leg beheer- en samenwerkingsgevolgen vast.
kind: procedure
platform: Microsoft Entra ID
difficulty: gevorderd
tech: [Microsoft Entra ID, identity architecture]
tags: [tenant, identiteit, multitenant]
related: [entra-id-gebruikers-groepen-graph, azure-landingzone-ontwerp, it-leveranciersbeoordeling-matrix]
status: official
source: Microsoft Entra tenant estate guidance introduction | https://learn.microsoft.com/en-us/entra/architecture/tenant-estate-guide | official | 2026-12-01
---

Het aantal Microsoft Entra-tenants is een architectuurkeuze met gevolgen voor beheer, beleid, gebruikerservaring en samenwerking. Microsoft beschrijft één productietenant als een eenvoudig uitgangspunt; meerdere tenants kunnen nodig zijn voor specifieke isolatie-, organisatie- of beheervereisten, maar verhogen coördinatie en configuratiecomplexiteit.

## Besluitpad

1. Verzamel drijfveren: wettelijke of organisatorische isolatie, fusies, onafhankelijk tenantbeleid, testbehoefte, externe samenwerking en bestaande directories.
2. Beoordeel of deze eisen binnen één tenant met beheerrollen, groepen, policies en resourcegrenzen kunnen worden opgelost.
3. Als extra tenants worden overwogen, beschrijf per tenant de rol, doelgroep, gegevens, applicaties en beheergrens.
4. Ontwerp accountlevenscyclus, cross-tenant toegang, Conditional Access-afstemming, identity synchronization waar van toepassing, licenties, support en audit.
5. Beoordeel blast radius en configuratiedrift: welke security-baselines moeten in elke tenant worden toegepast en hoe worden verschillen ontdekt?
6. Beschrijf tenantcreatie, eigenaarschap, noodtoegang, wijzigingsbeheer, monitoring en uitfasering.
7. Vergelijk opties op beveiliging, compliance, gebruikerservaring, operationele last en kosten; laat security, identity owners en business stakeholders besluiten.

## Besluit vastleggen

Leg aannames, alternatieven, afweging, eigenaar, risicoacceptatie en herzieningstriggers vast. Een tenant extra aanmaken is geen neutrale manier om een policyconflict te omzeilen; bewijs welk grensprobleem daarmee wordt opgelost en plan structurele tenantgovernance.

> [!LET OP] Microsofts tenant estate guidance betreft workforce-tenants en sluit customer identity/CIAM-tenants expliciet uit. Gebruik voor externe klantidentiteiten een passend apart ontwerptraject.

***

---
id: applicatiegeheimen-lifecycle-architectuur
title: Lifecycle voor applicatiegeheimen ontwerpen
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerp opslag, toegang, rotatie, gebruik en intrekking van secrets zonder credentials in code of configuratie te laten achterblijven.
kind: procedure
platform: Cloud- en applicatiearchitectuur
difficulty: gevorderd
tech: [secrets management, managed identity, Azure Key Vault]
tags: [secrets, rotatie, workload-identity]
related: [threat-model-dataflow-vertrouwensgrenzen, configuratiebaseline-driftbeheer, technische-risicoanalyse]
status: official
source: Architecture strategies for protecting application secrets | https://learn.microsoft.com/en-us/azure/well-architected/security/application-secrets | official | 2026-12-01
---

Applicatiegeheimen zijn bijvoorbeeld wachtwoorden, tokens, private keys en connection strings. Behandel hun volledige levenscyclus als onderdeel van het ontwerp. Waar een platform identity-based toegang ondersteunt, kan een managed/workload identity opgeslagen secrets voor die toegang vervangen.

## Ontwerpstappen

1. Inventariseer geheimen per workload en leg eigenaar, doel, consument en impact van compromittering vast.
2. Onderzoek of een geheim kan worden vervangen door een managed identity of andere federatieve identiteit.
3. Kies voor resterende secrets een beheerde opslagdienst met toegangscontrole, audit en netwerkgrenzen passend bij het risico.
4. Geef workloads alleen de minimale leesrechten die zij nodig hebben; scheid beheerrechten voor vault, applicatie en secretrotatie.
5. Ontwerp aanmaak, veilige distributie, rotatie, cache/verversing, intrekking en verwijdering.
6. Test rotatie end-to-end: de afhankelijkende applicatie moet de nieuwe waarde gebruiken voordat de oude onbruikbaar wordt.
7. Leg incidentstappen vast voor vermoedelijke blootstelling, inclusief wie een secret kan intrekken en hoe downtime wordt beperkt.

## Beheersing

Plaats geen secrets in broncode, tickets, logs of gewone configuratiebestanden. Bewaar metadata zoals eigenaar, vervaldatum en rotatieschema buiten de geheime waarde. Controleer toegang en auditgegevens periodiek. Rotatie-intervallen zijn risicogebonden; gebruik geen willekeurige universele termijn zonder beleid en technische haalbaarheid te beoordelen.

> [!LET OP] Rotatie kan productie verstoren als systemen de nieuwe waarde niet gelijktijdig verwerken. Test de overgang en intrekking in een representatieve omgeving.

***

---
id: cloudexit-portabiliteit-ontwerp
title: Cloudexit en dataportabiliteit vóór contractering ontwerpen
category: ontwerp
subcategory: Cloudarchitectuur
description: Maak afhankelijkheden, gegevensuitvoer, overdracht en beëindiging van een clouddienst toetsbaar voordat de dienst in gebruik gaat.
kind: template
platform: Cloud
difficulty: gevorderd
tech: [cloud, portabiliteit, exitplan]
tags: [cloudexit, dataportabiliteit, lock-in]
related: [it-leveranciersbeoordeling-matrix, migratieplan-opstellen, data-classificatie-retentieplan]
status: official
source: ENISA Cloud Computing Risk Assessment | https://www.enisa.europa.eu/publications/cloud-computing-risk-assessment | official | 2026-12-01
---

Dataportabiliteit en service-exit zijn eenvoudiger te ontwerpen vóórdat gegevens, integraties en bedrijfsprocessen sterk aan één clouddienst zijn gekoppeld. ENISA benoemt lock-in als cloudrisico en behandelt portability als onderdeel van exitbeoordeling. De precieze opties hangen af van dienstmodel, contract en gegevensformaat.

## Ontwerpchecklist

- **Gegevens:** welke gegevens, metadata, logs en configuraties moeten worden geëxporteerd? In welk formaat en met welke volledigheid?
- **Toegang:** welke identiteit, API, sleutel en rol mag export uitvoeren en wie kan toegang behouden tijdens beëindiging?
- **Afhankelijkheden:** welke API's, propriëtaire functies, gegevensmodellen, integraties en licenties maken overstap moeilijker?
- **Kosten en tijd:** welke export-, egress-, conversie-, parallelbedrijf- en ondersteuningkosten kunnen ontstaan?
- **Continuïteit:** hoe blijven gebruikers en bedrijfsprocessen werken tijdens export, validatie en overstap?
- **Retentie en verwijdering:** welke kopieën moeten blijven bestaan of worden verwijderd, en welk bewijs van verwijdering is beschikbaar?
- **Testbaarheid:** welke export- of herstelproef kan met representatieve gegevens veilig worden uitgevoerd?
- **Contract:** welke opzegtermijn, ondersteuning, formaat, kosten en verwijderbevestiging zijn schriftelijk overeengekomen?

## Acceptatie en beheer

Behandel exit als een toetsbaar ontwerpresultaat. Test een representatieve export vóór productie of bij een afgesproken reviewmoment. Controleer of het ontvangende systeem de bestanden kan lezen en of volledigheid, relaties en metadata behouden blijven. Registreer beperkingen en wijs eigenaren toe voor resterende risico's.

> [!LET OP] Een downloadknop of API bewijst niet dat een complete dienst overdraagbaar is. Vergelijk het exportresultaat met de bedrijfsbehoefte en de contractuele exitvoorwaarden.

***

---
id: architectuurreview-proces-ontwerpen
title: Architectuurreview procesmatig voorbereiden en opvolgen
category: ontwerp
subcategory: Architectuurgovernance
description: Beoordeel een workloadontwerp met belanghebbenden, expliciete kwaliteitseisen, afwegingen en opvolgbare aanbevelingen.
kind: procedure
platform: IT- en cloudarchitectuur
difficulty: gemiddeld
tech: [architectuurreview, Well-Architected]
tags: [architectuur, review, kwaliteitsdoelen]
related: [architectuur-besluitregistratie-adr, requirements-verzamelen, technische-risicoanalyse, operational-readiness-acceptatie]
status: practice
source: Azure Well-Architected Review assessment | https://learn.microsoft.com/en-us/azure/architecture/framework/implementing-recommendations | practice | 2026-12-01
---

Een architectuurreview brengt een team bij elkaar om te onderzoeken of een ontwerp past bij doelen en kwaliteitseisen. Een self-assessment kan structuur geven, maar vervangt geen technisch bewijs, securityreview of formele productieacceptatie.

## Review voorbereiden

1. Bepaal doel, scope, beslisser, deelnemers en gewenste uitkomst.
2. Deel architectuurdiagrammen, gebruikersscenario's, gegevensstromen, afhankelijkheden en belangrijke ontwerpbesluiten vooraf.
3. Benoem welke eisen leidend zijn, zoals betrouwbaarheid, beveiliging, kosten, operationele eenvoud en performance.
4. Verzamel observaties en meetgegevens voor bestaande workloads; markeer aannames bij een nieuw ontwerp.
5. Gebruik een checklist of passend framework om vragen te structureren, maar selecteer criteria die bij de workload passen.

## Review en opvolging

Bespreek per bevinding: bewijs, risico of gemiste kans, impact, aanbevolen actie, eigenaar en prioriteit. Scheid blockers van optimalisaties. Laat relevante proceseigenaren besluiten over trade-offs en restrisico.

Leg uitkomst, deelnemers, datum, aannames, besluiten en acties vast. Volg aanbevelingen in de normale backlog of het risicoproces en herhaal de review na wezenlijke architectuurwijziging of op een afgesproken ritme. Gebruik opeenvolgende reviewmomenten om verbetering te volgen; behandel een score niet als garantie of certificering.

> [!INFO] Microsofts Well-Architected Review is gericht op Azure-workloads. Gebruik het framework alleen waar de workload en het doel passen; voor andere platformen kies je een passend reviewkader.


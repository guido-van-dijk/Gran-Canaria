/* demo: alleen actief met ?demo in het adres. Levert een verzonnen organisatie in het geheugen.
   Niets wordt opgeslagen of naar de server gestuurd; herladen begint opnieuw. local.js leest window.S3DEMO. */
(function(){
  if(!new URLSearchParams(location.search).has('demo'))return;
  const D=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  const doel={helder:true,organisatie:true,relevant:true,passend:true};
  const kringen={
    hoofd:{naam:'Waterkant Fietsen',soort:'mt',ouder:'',leden:['Iris','Joost','Fatima','Ruben'],facilitator:'Iris',notulist:'Ruben',vertegenwoordiger:'',gemaakt:D(-300)},
    klant:{naam:'Klantkring',soort:'team',ouder:'hoofd',leden:['Sam','Noor','Joost','Mila'],facilitator:'Noor',notulist:'Mila',vertegenwoordiger:'Joost',gemaakt:D(-280)},
    werkplaats:{naam:'Werkplaats',soort:'team',ouder:'hoofd',leden:['Fatima','Bram','Yusuf','Lotte','Daan'],facilitator:'Bram',notulist:'Lotte',vertegenwoordiger:'Fatima',gemaakt:D(-279)},
    web:{naam:'Webwinkel',soort:'werkgroep',ouder:'klant',leden:['Ruben','Mila','Eva'],facilitator:'',notulist:'',vertegenwoordiger:'Ruben',gemaakt:D(-120)}};
  const d=(kring,status,prio,titel,spanning,x={})=>({kring,status,prio,titel,spanning,soort:'probleem',melder:'',eigenaar:'',gemaakt:D(-20),...x});
  const bes=(tekst,van,tot,wie,criteria,zorgen)=>({tekst,datum:D(van),evaluatie:D(tot),wie,criteria,uitkomst:'',zorgen:zorgen||[]});
  const drivers={
    levertijd:d('klant','driver','hoog','Verschillende levertijden','Klanten krijgen van ons steeds verschillende levertijden te horen.',{melder:'Sam',eigenaar:'Noor',gemaakt:D(-9),
      situatie:'Verkoop en klantenservice gebruiken elk een eigen lijst met levertijden.',effect:'Klanten horen twee verschillende datums en bellen gemiddeld drie keer.',impact:'We verliezen vertrouwen en tijd die we aan klanten willen besteden.',behoefte:'Eén betrouwbare levertijd, voor iedereen gelijk.',uitkomst:'Een klant hoort overal dezelfde datum.',
      overleg:{stap:0,ronde:1,v2:true,doel:{...doel},voorstel:'We proberen vier weken één gedeeld overzicht met levertijden. De planner werkt het elke ochtend voor 9 uur bij. Verkoop en klantenservice gebruiken alleen dit overzicht.',leden:['Sam','Noor','Joost','Mila'].map(l=>({lid:l}))}}),
    retour:d('klant','spanning','middel','','Retouren blijven soms een week in de gang staan.',{melder:'Mila',gemaakt:D(-3)}),
    proefrit:d('klant','spanning','laag','Proefritten op zaterdag','Op zaterdag willen veel mensen een proefrit, maar er is dan maar één begeleider.',{melder:'Joost',soort:'kans',gemaakt:D(-6)}),
    klacht:d('klant','besluit','middel','Klachten kwijt tussen twee mensen','Klachten bleven liggen omdat niemand wist wie ze oppakte.',{melder:'Noor',eigenaar:'Mila',gemaakt:D(-74),situatie:'Klachten kwamen binnen via vier kanalen.',behoefte:'Elke klacht heeft binnen een dag een eigenaar.',besluit:bes('Elke klacht komt op één bord. Wie hem het eerst ziet, zet een naam erbij.',-60,-4,'Mila','Minder dan 2 klachten per maand zonder eigenaar na een dag.',[{lid:'Joost',tekst:'Kijken we op drukke dagen wel op het bord?'}])}),
    open:d('klant','besluit','laag','Ruimere belmomenten','Klanten die overdag werken, kunnen ons niet bereiken.',{melder:'Sam',eigenaar:'Sam',gemaakt:D(-50),situatie:'We zijn telefonisch bereikbaar van 9 tot 17 uur.',behoefte:'Ook wie overdag werkt, kan ons bereiken.',besluit:bes('Op dinsdag en donderdag zijn we tot 20 uur bereikbaar, bij toerbeurt.',-34,18,'Sam','Minstens 10 gesprekken per avond.')}),
    garantie:d('klant','klaar','middel','Onduidelijke garantie','Iedereen gaf een ander antwoord over garantie.',{melder:'Noor',eigenaar:'Noor',gemaakt:D(-170),situatie:'Er was geen gedeelde tekst.',behoefte:'Eén antwoord over garantie.',besluit:bes('We gebruiken één vaste garantietekst.',-150,-60,'Noor','Geen tegenstrijdige antwoorden.'),evaluaties:[{datum:D(-60),uitkomst:'beëindigd',notitie:'De tekst staat nu op de website.'}]}),
    planning:d('werkplaats','voorstel','hoog','Planning wijzigt te vaak','We beginnen soms drie keer opnieuw aan dezelfde fiets.',{melder:'Bram',eigenaar:'Fatima',gemaakt:D(-16),situatie:'De planning wijzigt gemiddeld twee keer per dag.',behoefte:'Een planning waar we een halve dag op kunnen bouwen.',overleg:{stap:1,ronde:1,v2:true,doel:{...doel},voorstel:'Wijzigingen gaan alleen nog om 12 uur in. Spoed loopt via Fatima.',leden:[]}}),
    onderdelen:d('werkplaats','driver','middel','Onderdelen raken op','Kettingen en remblokken zijn regelmatig op.',{melder:'Yusuf',eigenaar:'Yusuf',gemaakt:D(-22),situatie:'We merken pas dat iets op is als we het nodig hebben.',behoefte:'Veelgebruikte onderdelen zijn altijd op voorraad.',herkomst:[{van:'klant',naar:'werkplaats',datum:D(-19),notitie:'Dit hoort bij de voorraad van de werkplaats.',door:'Joost'}]}),
    opruimen:d('werkplaats','consent','middel','Werkbanken opruimen','Aan het eind van de dag is het een rommel.',{melder:'Lotte',eigenaar:'Lotte',gemaakt:D(-28),situatie:'Gereedschap ligt ’s ochtends vaak niet op zijn plek.',behoefte:'Iedereen kan ’s ochtends direct beginnen.'}),
    veilig:d('werkplaats','besluit','hoog','Veilig tillen','Twee collega’s kregen rugklachten.',{melder:'Daan',eigenaar:'Daan',gemaakt:D(-95),situatie:'E-bikes worden met de hand op de bok getild.',behoefte:'Niemand tilt alleen een e-bike.',besluit:bes('E-bikes gaan altijd met de lift op de bok.',-80,9,'Daan','Geen nieuwe rugklachten.')}),
    leerwerk:d('werkplaats','besluit','laag','Leerwerkplek','We willen graag jonge monteurs opleiden.',{soort:'kans',melder:'Fatima',eigenaar:'Bram',gemaakt:D(-66),situatie:'Er is vraag naar leerwerkplekken.',behoefte:'Eén goed begeleide leerwerkplek.',besluit:bes('We starten met één leerling. Bram begeleidt.',-40,70,'Bram','Na een half jaar werkt de leerling zelfstandig aan een beurt.')}),
    fotos:d('web','driver','middel','Te weinig foto’s bij tweedehands','Tweedehands fietsen blijven online lang staan.',{melder:'Eva',eigenaar:'Eva',gemaakt:D(-12),situatie:'Bij de helft van de fietsen staat maar één foto.',behoefte:'Een koper ziet online in welke staat de fiets is.'}),
    zoek:d('web','spanning','middel','','Klanten vinden de bakfietsen niet op de website.',{melder:'Mila',gemaakt:D(-2)}),
    rooster:d('hoofd','consent','hoog','Zaterdagen eerlijk verdelen','Steeds dezelfde mensen werken op zaterdag.',{melder:'Ruben',eigenaar:'Iris',gemaakt:D(-31),situatie:'Vijf van de twaalf mensen werken bijna elke zaterdag.',behoefte:'Een verdeling die iedereen redelijk vindt.'}),
    cijfers:d('hoofd','besluit','middel','Cijfers voor iedereen','Kringen beslissen zonder te weten hoe we ervoor staan.',{melder:'Joost',eigenaar:'Ruben',gemaakt:D(-58),situatie:'Alleen de leiding ziet de maandcijfers.',behoefte:'Elke kring kan beslissen op basis van actuele cijfers.',besluit:bes('Ruben deelt elke eerste maandag de cijfers met alle kringen.',-45,26,'Ruben','Elke kring gebruikt de cijfers minstens één keer per kwartaal.')})};
  const domeinen={
    dkl:{naam:'Contact met klanten',belegdBij:'Klantkring',delegator:'Waterkant Fietsen',doel:'Klanten krijgen snel een eerlijk en duidelijk antwoord.',verantwoordelijkheden:'Verkoop\nKlantenservice\nKlachten',randvoorwaarden:'Korting tot 10 procent zonder overleg.',evaluatie:D(40),kring:'klant'},
    dwp:{naam:'Reparatie en montage',belegdBij:'Werkplaats',delegator:'Waterkant Fietsen',doel:'Elke fiets gaat veilig en op tijd de deur uit.',verantwoordelijkheden:'Planning\nVoorraad\nKwaliteitscontrole',randvoorwaarden:'Bestellingen tot 1.000 euro zonder overleg.',evaluatie:D(62),kring:'werkplaats'}};
  const rol=(kring,naam,doel,v,houder,van,tot,kringRol)=>({kring,naam,doel,verantwoordelijkheden:v,randvoorwaarden:'',houder,vanaf:houder?D(van):'',termijnTot:houder?D(tot):'',status:houder?'bezet':'open',kringRol:kringRol||'',historie:[],gemaakt:D(-200)});
  const rollen={
    r1:rol('klant','Facilitator','De kring heeft overleg nodig dat tot besluiten leidt.','Overleg voorbereiden\nStappen en tijd bewaken','Noor',-170,12,'facilitator'),
    r2:rol('klant','Planner','Iedereen heeft dezelfde, actuele levertijden nodig.','Overzicht met levertijden bijhouden\nWijzigingen doorgeven','Mila',-30,150),
    r3:rol('klant','Gastheer of gastvrouw','Bezoekers willen zich meteen geholpen voelen.','Bezoekers ontvangen\nProefritten inplannen','',0,0),
    r4:rol('werkplaats','Voorraadbeheer','Monteurs hebben onderdelen nodig op het moment dat ze eraan toe zijn.','Voorraad tellen\nBestellen','Yusuf',-380,-15),
    r5:rol('werkplaats','Facilitator','De werkplaats heeft korte overleggen nodig met duidelijke uitkomsten.','Overleg leiden','Bram',-100,265,'facilitator')};
  const ov=(kring,titel,dag,status,items,x={})=>({kring,titel,datum:D(dag),status,items,tijdbox:{},besproken:status==='afgerond'?[...items]:[],checkin:'',retro:{goed:'',beter:'',acties:[]},gemaakt:D(dag-7),...(status==='afgerond'?{afgerond:D(dag)}:{}),...x});
  const overleggen={
    o1:ov('klant','Kringoverleg Klantkring',1,'gepland',['levertijd','retour'],{tijdbox:{levertijd:'25',retour:'10'}}),
    o2:ov('klant','Kringoverleg Klantkring',-27,'afgerond',['open'],{retro:{goed:'We hielden ons aan de tijd.',beter:'Stuur voorstellen een dag eerder rond.',acties:[]}}),
    o3:ov('werkplaats','Werkplaatsoverleg',-13,'afgerond',['veilig']),
    o4:ov('werkplaats','Werkplaatsoverleg',5,'gepland',['planning','opruimen']),
    o5:ov('hoofd','Algemeen overleg',-20,'afgerond',['cijfers']),
    o6:ov('hoofd','Algemeen overleg',8,'gepland',['rooster'])};
  window.S3DEMO={start:'klant',cols:{kringen,drivers,domeinen,rollen,overleggen}};

  const st=document.createElement('style');
  st.textContent='.demo-bar{background:light-dark(#fff1ea,#3a2013);color:light-dark(#0d0e10,#eceef0);border-bottom:1px solid var(--acc);font-size:15px}.demo-bar .wrap{display:flex;flex-wrap:wrap;gap:4px 18px;align-items:center;padding:8px max(5vw,16px)}.demo-bar a{min-height:32px;display:inline-flex;align-items:center;color:inherit}';
  document.head.append(st);
  document.addEventListener('DOMContentLoaded',()=>{
    const b=document.createElement('div');b.className='demo-bar';b.setAttribute('role','note');
    b.innerHTML='<div class="wrap"><span><b>Demo.</b> Een verzonnen organisatie. Klik gerust rond: er wordt niets bewaard.</span><a href="?demo" id="demoNieuw">Opnieuw beginnen</a><a href="./" id="demoUit">Demo verlaten</a></div>';
    document.body.prepend(b);
    document.getElementById('demoNieuw').addEventListener('click',e=>{e.preventDefault();history.replaceState(null,'',location.pathname+'?demo#overzicht');location.reload()});
  });
})();

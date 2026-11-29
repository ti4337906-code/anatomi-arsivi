(function () {
  "use strict";

  function normKey(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[’'`]/g, "")
      .replace(/\([^)]*\)/g, " ")
      .replace(/[-–—]/g, " ")
      .replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s")
      .replace(/ı/g, "i").replace(/ö/g, "o").replace(/ç/g, "c")
      .replace(/\baa\.\s*/g, "arteriae ")
      .replace(/\ba\.\s*/g, "arteria ")
      .replace(/\bvv\.\s*/g, "venae ")
      .replace(/\bv\.\s*/g, "vena ")
      .replace(/\brr\.\s*/g, "rami ")
      .replace(/\br\.\s*/g, "ramus ")
      .replace(/\blig\.\s*/g, "ligamentum ")
      .replace(/\bm\.\s*/g, "musculus ")
      .replace(/\bn\.\s*/g, "nervus ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function stripSides(s) {
    return normKey(s)
      .replace(/\b(dextra|dexter|dextrum|dextri|dextro|sinistra|sinister|sinistrum|sinistri|sinistro)\b/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  // sys: "arter" (root: aorta ascendens), "ven" (root: vena cava superior / inferior / sinus coronarius),
  //      "portal" (drains via vena portae -> venae hepaticae -> VCI), "pulm", "airway", "biliary"
  const RAW_NODES = [
    // ==================== HEART CHAMBERS & ROOTS ====================
    { id: "ventriculus sinister", sys: "arter", reg: "Kalp & Aort", up: [], root: true, no: "Sol karıncık; sistemik dolaşımın pompası (aorta ascendens çıkışı)" },
    { id: "aorta ascendens", sys: "arter", reg: "Kalp & Aort", up: ["ventriculus sinister"], root: true, aliases: ["pars ascendens aortae", "aorta", "bulbus aortae", "sinus aortae", "ostium aortae", "valva aortae"], comp: "Sinus transversus pericardii ön duvarı (truncus pulmonalis ile)", no: "Tüm sistemik arterlerin ana kökü. İlk dalları sağ ve sol koroner arterlerdir." },
    { id: "arcus aortae", sys: "arter", reg: "Kalp & Aort", up: ["aorta ascendens"], comp: "Altında ligamentum arteriosum + n. laryngeus recurrens sinister döner; üst mediastinum", no: "3 ana dal verir: truncus brachiocephalicus, a. carotis communis sinistra, a. subclavia sinistra." },
    { id: "aorta thoracica", sys: "arter", reg: "Toraks", up: ["arcus aortae"], aliases: ["aorta descendens"], comp: "Mediastinum posterius, sol akciğerde sulcus aorticus yapar; T12 hiatus aorticus'tan geçer", no: "T4'ten T12 hiatus aorticus'a kadar uzanır; arkada nn. intercostales, ductus thoracicus ve v. azygos ile komşudur." },
    { id: "aorta abdominalis", sys: "arter", reg: "Abdomen", up: ["aorta thoracica"], aliases: ["bifurcatio aortae"], comp: "T12 hiatus aorticus (başlangıç) → L4 bifurcatio aortae; sağında VCI", no: "T12–L4 arası karın ve pelvis/alt ekstremite arterlerini verir." },

    // ==================== CORONARY ARTERIES ====================
    { id: "arteria coronaria dextra", sys: "arter", reg: "Kalp & Aort", up: ["aorta ascendens"], aliases: ["ostium arteriae coronariae dextrae"], comp: "Sulcus coronarius içinde v. cardiaca parva ile; auricula dextra altı", no: "Sağ atriyum, sağ ventrikül ve %85 olguda septum/arka duvarı besler; SA ve AV nodu genellikle bu damar besler." },
    { id: "ramus coni arteriosi", sys: "arter", reg: "Kalp & Aort", up: ["arteria coronaria dextra"], no: "Conus arteriosus'u (infundibulum) besleyen ilk dallardan." },
    { id: "ramus nodi sinuatrialis", sys: "arter", reg: "Kalp & Aort", up: ["arteria coronaria dextra"], comp: "Vena cava superior açılış bölgesi / crista terminalis üstü", no: "Olguların ~%60'ında RCA'dan (~%40 LCX'ten) çıkar." },
    { id: "ramus marginalis dexter", sys: "arter", reg: "Kalp & Aort", up: ["arteria coronaria dextra"], comp: "Margo acutus (alt kenar)", no: "Sağ ventrikül ön yüzünü besler." },
    { id: "ramus interventricularis posterior", sys: "arter", reg: "Kalp & Aort", up: ["arteria coronaria dextra"], comp: "Sulcus interventricularis posterior içinde vena cardiaca media ile birlikte seyreder", no: "PDA: Sağ dominant kalpte (%85) RCA'dan çıkar; arka 1/3 septumu ve inferior duvarı besler." },

    { id: "arteria coronaria sinistra", sys: "arter", reg: "Kalp & Aort", up: ["aorta ascendens"], aliases: ["ostium arteriae coronariae sinistrae", "lca"], comp: "Truncus pulmonalis ile auricula sinistra arasında kısa gövde", no: "İki ana uç dala ayrılır: LAD (r. interventricularis anterior) ve LCX (r. circumflexus)." },
    { id: "ramus interventricularis anterior", sys: "arter", reg: "Kalp & Aort", up: ["arteria coronaria sinistra"], aliases: ["lad", "ramus interventricularis anterior arteriae coronariae sinistrae"], comp: "Sulcus interventricularis anterior içinde vena cardiaca magna ile birlikte seyreder", no: "LAD: Sol ventrikül ön duvarı, apex ve septumun ön 2/3'ünü besler. En sık tıkanan koroner dal." },
    { id: "ramus lateralis arteriae coronariae sinistrae", sys: "arter", reg: "Kalp & Aort", up: ["ramus interventricularis anterior"], aliases: ["ramus diagonalis", "diagonal dal"], no: "LAD'den ayrılıp sol ventrikül ön-yan duvarına gider." },
    { id: "ramus circumflexus", sys: "arter", reg: "Kalp & Aort", up: ["arteria coronaria sinistra"], aliases: ["lcx"], comp: "Sol sulcus coronarius içinde sinus coronarius ve v. cardiaca magna ile", no: "Sol kalp kenarını dolanarak arka yüze gider." },
    { id: "ramus marginalis sinister", sys: "arter", reg: "Kalp & Aort", up: ["ramus circumflexus"], comp: "Margo obtusus (sol kenar)", no: "Sol ventrikül lateral duvarını besler." },

    // ==================== ARCH OF AORTA & HEAD/NECK ====================
    { id: "truncus brachiocephalicus", sys: "arter", reg: "Baş & Boyun", up: ["arcus aortae"], comp: "Articulatio sternoclavicularis dextra arkasında ikiye ayrılır", no: "Arcus aortae'nın ilk ve en kalın dalı; yalnızca sağ taraftadır." },
    { id: "arteria carotis communis dextra", sys: "arter", reg: "Baş & Boyun", up: ["truncus brachiocephalicus"], comp: "Vagina carotica (a. carotis communis + v. jugularis interna + n. vagus)", no: "Sağ tarafta truncus brachiocephalicus'tan çıkar; C3-C4 (cartilago thyroidea üst kenarı) seviyesinde ayrılır." },
    { id: "arteria carotis communis sinistra", sys: "arter", reg: "Baş & Boyun", up: ["arcus aortae"], comp: "Vagina carotica (a. carotis communis + v. jugularis interna + n. vagus)", no: "Sol tarafta doğrudan arcus aortae'dan çıkar." },
    { id: "arteria carotis communis", sys: "arter", reg: "Baş & Boyun", up: ["arcus aortae", "truncus brachiocephalicus"], aliases: ["bifurcatio carotidis", "sinus caroticus"], comp: "Vagina carotica içinde v. jugularis interna (lateral) ve n. vagus (arka) ile; C3-C4 bifurcatio carotidis", no: "Sağda truncus brachiocephalicus'tan, solda doğrudan arcus aortae'dan çıkar. Boyunda yan dal vermez." },
    { id: "arteria carotis interna", sys: "arter", reg: "Baş & Boyun", up: ["arteria carotis communis"], aliases: ["arteria carotis interna dextra", "arteria carotis interna sinistra", "canalis caroticus"], comp: "Canalis caroticus ve sinus cavernosus içinden (plexus caroticus internus ve n. abducens ile) geçer", no: "Boyunda hiç dal vermez! Beynin ön 2/3'ünü ve gözü (a. ophthalmica) besler." },
    { id: "arteria ophthalmica", sys: "arter", reg: "Baş & Boyun", up: ["arteria carotis interna"], comp: "Canalis opticus'tan nervus opticus ile geçer", no: "Orbita ve burun tavanı/ön kısmını besleyen ilk büyük kafa içi dalı." },
    { id: "arteria ethmoidalis anterior", sys: "arter", reg: "Baş & Boyun", up: ["arteria ophthalmica"], comp: "Nervus ethmoidalis anterior ve lamina cribrosa ile seyreder", no: "Burun boşluğu ön-üst kısmı ve Kiesselbach (Little) pleksusuna katılır." },
    { id: "arteria cerebri anterior", sys: "arter", reg: "Baş & Boyun", up: ["arteria carotis interna"], comp: "Corpus callosum etrafında seyreder; Willis poligonunun ön parçası", no: "Serebral hemisferlerin medial yüzünü besler." },

    { id: "arteria carotis externa", sys: "arter", reg: "Baş & Boyun", up: ["arteria carotis communis"], aliases: ["arteria carotis externa dextra", "arteria carotis externa sinistra"], comp: "Trigonum caroticum'da başlar, glandula parotidea içinde iki uç dala ayrılır", no: "Boyun ve yüzü besleyen 6 yan dal + 2 uç dal (a. maxillaris ve a. temporalis superficialis) verir." },
    { id: "arteria thyroidea superior", sys: "arter", reg: "Baş & Boyun", up: ["arteria carotis externa"], comp: "N. laryngeus superior'un r. externus'u ile komşu", no: "A. carotis externa'nın ilk ön dalıdır." },
    { id: "arteria laryngea superior", sys: "arter", reg: "Baş & Boyun", up: ["arteria thyroidea superior"], comp: "Membrana thyrohyoidea'yı n. laryngeus superior'un r. internus'u ile birlikte deler", no: "Larinksin vokal kord üstü (supraglottik) kısmını besler." },
    { id: "arteria lingualis", sys: "arter", reg: "Baş & Boyun", up: ["arteria carotis externa"], comp: "Os hyoideum büyük boynuzu üstünden m. hyoglossus derininden geçer", no: "Dili besler." },
    { id: "arteria facialis", sys: "arter", reg: "Baş & Boyun", up: ["arteria carotis externa"], aliases: ["circulus arteriosus labiorum"], comp: "Glandula submandibularis'e yaslanır, mandibula alt kenarından m. masseter önünden yüze çıkar", no: "Yüzü besleyen kıvrımlı arter; nabzı mandibula alt kenarında alınır." },
    { id: "arteria palatina ascendens", sys: "arter", reg: "Baş & Boyun", up: ["arteria facialis"], no: "A. facialis'in servikal dalı; yumuşak damak ve tonsillaya gider." },
    { id: "ramus tonsillaris arteriae facialis", sys: "arter", reg: "Baş & Boyun", up: ["arteria facialis"], no: "Tonsilla palatina'nın ana arterlerinden." },
    { id: "rami glandulares arteriae facialis", sys: "arter", reg: "Baş & Boyun", up: ["arteria facialis"], no: "Glandula submandibularis'i besler." },
    { id: "arteria submentalis", sys: "arter", reg: "Baş & Boyun", up: ["arteria facialis"], comp: "M. mylohyoideus altı, venter anterior m. digastrici komşuluğu", no: "Çene altı bölgesini besler." },
    { id: "arteria labialis inferior", sys: "arter", reg: "Baş & Boyun", up: ["arteria facialis"], comp: "Circulus arteriosus labiorum", no: "Alt dudağı besler." },
    { id: "arteria labialis superior", sys: "arter", reg: "Baş & Boyun", up: ["arteria facialis"], comp: "Circulus arteriosus labiorum; septum nasi'ye dal verir", no: "Üst dudak ve burun septumu ön kısmına (Kiesselbach) katılır." },
    { id: "ramus lateralis nasi", sys: "arter", reg: "Baş & Boyun", up: ["arteria facialis"], no: "Burun kanadını (ala nasi) besler." },
    { id: "arteria angularis", sys: "arter", reg: "Baş & Boyun", up: ["arteria facialis"], comp: "V. angularis ile birlikte göz iç köşesi; v. ophthalmica ile kavernöz sinüs bağlantısı", no: "A. facialis'in göz iç köşesindeki uç dalı." },
    { id: "arteria pharyngea ascendens", sys: "arter", reg: "Baş & Boyun", up: ["arteria carotis externa"], aliases: ["rami arteriae pharyngeae ascendentis"], no: "A. carotis externa'nın tek medial ve en ince dalıdır." },
    { id: "arteria occipitalis", sys: "arter", reg: "Baş & Boyun", up: ["arteria carotis externa"], comp: "Venter posterior m. digastrici alt sınırı ve sulcus arteriae occipitalis", no: "Arka dallardandır; saçlı derinin arka kısmını besler." },
    { id: "arteria sternocleidomastoidea", sys: "arter", reg: "Baş & Boyun", up: ["arteria occipitalis"], no: "M. sternocleidomastoideus'u besler (a. occipitalis veya a. thyroidea sup. dalı)." },
    { id: "arteria auricularis posterior", sys: "arter", reg: "Baş & Boyun", up: ["arteria carotis externa"], no: "Kulak arkası ve dış kulak yolunu besler." },
    { id: "arteria temporalis superficialis", sys: "arter", reg: "Baş & Boyun", up: ["arteria carotis externa"], comp: "N. auriculotemporalis ile birlikte arcus zygomaticus önünden geçer", no: "A. carotis externa'nın iki uç dalından biridir; nabzı kulak önünden alınır." },
    { id: "arteria transversa faciei", sys: "arter", reg: "Baş & Boyun", up: ["arteria temporalis superficialis"], comp: "Ductus parotideus'un hemen üzerinde ve paralel seyreder", no: "Parotis içinde a. temporalis superficialis'ten ayrılır." },
    { id: "arteria temporalis media", sys: "arter", reg: "Baş & Boyun", up: ["arteria temporalis superficialis"], no: "M. temporalis derinini besler." },
    { id: "ramus frontalis arteriae temporalis superficialis", sys: "arter", reg: "Baş & Boyun", up: ["arteria temporalis superficialis"], no: "Alın bölgesine giden uç dal." },
    { id: "ramus parietalis arteriae temporalis superficialis", sys: "arter", reg: "Baş & Boyun", up: ["arteria temporalis superficialis"], no: "Paryetal kafa derisini besleyen uç dal." },
    { id: "arteria maxillaris", sys: "arter", reg: "Baş & Boyun", up: ["arteria carotis externa"], comp: "Fossa infratemporalis ve fossa pterygopalatina", no: "A. carotis externa'nın kalın uç dalı; dişler, çiğneme kasları, dura (a. meningea media) ve burunu besler." },
    { id: "arteria sphenopalatina", sys: "arter", reg: "Baş & Boyun", up: ["arteria maxillaris"], comp: "Foramen sphenopalatinum'dan burun boşluğuna girer", no: "A. maxillaris'in uç dalı; posterior epistaksislerin (arka burun kanaması) ana kaynağıdır." },
    { id: "arteria palatina descendens", sys: "arter", reg: "Baş & Boyun", up: ["arteria maxillaris"], comp: "Canalis palatinus major içinden aşağı iner", no: "A. palatina major ve minores dallarını verir." },
    { id: "arteria palatina major", sys: "arter", reg: "Baş & Boyun", up: ["arteria palatina descendens"], comp: "N. palatinus major ile birlikte canalis incisivus yönüne ilerler", no: "Sert damağı ve septum ön-altını besler." },
    { id: "arteriae palatinae minores", sys: "arter", reg: "Baş & Boyun", up: ["arteria palatina descendens"], comp: "Nn. palatini minores ile", no: "Yumuşak damak ve tonsillayı besler." },
    { id: "arteriae nasales posteriores laterales et septales", sys: "arter", reg: "Baş & Boyun", up: ["arteria sphenopalatina"], aliases: ["arteria septi nasi"], no: "Konkalar ve septumun arka-alt kısmını besler." },

    // ==================== SUBCLAVIAN & UPPER LIMB ====================
    { id: "arteria subclavia dextra", sys: "arter", reg: "Üst Ekstremite", up: ["truncus brachiocephalicus"], comp: "M. scalenus anterior tarafından 3 parçaya ayrılır; 1. kaburga dış kenarında a. axillaris olur", no: "Sağda truncus brachiocephalicus'tan çıkar." },
    { id: "arteria subclavia sinistra", sys: "arter", reg: "Üst Ekstremite", up: ["arcus aortae"], comp: "M. scalenus anterior tarafından 3 parçaya ayrılır; sol akciğerde sulcus yapar", no: "Solda doğrudan arcus aortae'dan çıkar." },
    { id: "arteria subclavia", sys: "arter", reg: "Üst Ekstremite", up: ["arcus aortae", "truncus brachiocephalicus"], comp: "M. scalenus anterior arkası (2. parça), plexus brachialis ile komşu; 1. costa dış kenarında a. axillaris olur", no: "Sağda truncus brachiocephalicus'tan, solda arcus aortae'dan çıkar." },
    { id: "arteria vertebralis", sys: "arter", reg: "Baş & Boyun", up: ["arteria subclavia"], comp: "C6–C1 processus transversus foramen transversarium'larından geçer, foramen magnum'dan girer", no: "A. subclavia'nın ilk dalı; beynin arka 1/3'ünü (baziler arter olarak) besler." },
    { id: "arteria thoracica interna", sys: "arter", reg: "Toraks", up: ["arteria subclavia"], comp: "Sternum'un ~1-2 cm lateralinde vena thoracica interna ile aşağı iner", no: "6. interkostal aralıkta a. epigastrica superior ve a. musculophrenica'ya ayrılır; koroner by-pass greftidir (LIMA)." },
    { id: "arteria pericardiacophrenica", sys: "arter", reg: "Toraks", up: ["arteria thoracica interna"], comp: "Nervus phrenicus ile birlikte perikard ile plevra arasından iner", no: "Perikard ve diyaframı besler." },
    { id: "arteriae intercostales anteriores", sys: "arter", reg: "Toraks", up: ["arteria thoracica interna"], comp: "İlk 6 interkostal aralıkta a. thoracica interna'dan (7-9 a. musculophrenica'dan)", no: "A. intercostalis posterior ile anastomoz yapar." },
    { id: "arteria musculophrenica", sys: "arter", reg: "Toraks", up: ["arteria thoracica interna"], comp: "Arcus costalis boyunca ilerler", no: "7-9. ön interkostal arterleri verir ve diyaframı besler." },
    { id: "arteria epigastrica superior", sys: "arter", reg: "Abdomen", up: ["arteria thoracica interna"], comp: "Trigonum sternocostale (Larrey) içinden rektus kılıfına girer", anast: ["arteria epigastrica inferior"], no: "Karın ön duvarı üst kısmını besler ve göbek çevresinde a. epigastrica inferior ile anastomoz yapar." },

    { id: "truncus thyrocervicalis", sys: "arter", reg: "Baş & Boyun", up: ["arteria subclavia"], comp: "M. scalenus anterior medial kenarı hizası", no: "Kısa gövde; a. thyroidea inferior, a. suprascapularis ve a. transversa colli'yi verir." },
    { id: "arteria thyroidea inferior", sys: "arter", reg: "Baş & Boyun", up: ["truncus thyrocervicalis"], comp: "N. laryngeus recurrens ile yakın komşuluk (tiroid cerrahisi!)", no: "Tiroid alt kutbu ve paratiroidleri besler; a. laryngea inferior'u verir." },
    { id: "arteria laryngea inferior", sys: "arter", reg: "Baş & Boyun", up: ["arteria thyroidea inferior"], comp: "N. laryngeus recurrens ile birlikte m. constrictor pharyngis inferior altından girer", no: "Larinksin vokal kord altı (infraglottik) bölgesini besler." },
    { id: "arteria cervicalis ascendens", sys: "arter", reg: "Baş & Boyun", up: ["arteria thyroidea inferior"], comp: "M. scalenus anterior ön yüzünde n. phrenicus ile komşu", no: "Boyun derin kaslarını besler." },
    { id: "arteria suprascapularis", sys: "arter", reg: "Üst Ekstremite", up: ["truncus thyrocervicalis"], comp: "Lig. transversum scapulae superius'un ÜSTÜNDEN geçer (n. suprascapularis altından!)", anast: ["arteria circumflexa scapulae", "arteria dorsalis scapulae"], no: "Skapula çevresi anastomozuna katılır." },
    { id: "arteria transversa colli", sys: "arter", reg: "Üst Ekstremite", up: ["truncus thyrocervicalis"], no: "Trapez ve boyun lateral kaslarına gider; bazen a. dorsalis scapulae buradan çıkar." },
    { id: "arteria dorsalis scapulae", sys: "arter", reg: "Üst Ekstremite", up: ["arteria subclavia", "arteria transversa colli"], comp: "Skapula medial kenarı boyunca m. rhomboideus'ların derininde", anast: ["arteria suprascapularis", "arteria circumflexa scapulae"], no: "Genellikle a. subclavia 3. parçasından (veya a. transversa colli'den) çıkar; skapula anastomozuna katılır." },

    { id: "truncus costocervicalis", sys: "arter", reg: "Toraks", up: ["arteria subclavia"], no: "A. intercostalis suprema ve a. cervicalis profunda'ya ayrılır." },
    { id: "arteria intercostalis suprema", sys: "arter", reg: "Toraks", up: ["truncus costocervicalis"], no: "1. ve 2. posterior interkostal arterleri (a. intercostalis posterior prima et secunda) verir." },
    { id: "arteria intercostalis posterior prima", sys: "arter", reg: "Toraks", up: ["arteria intercostalis suprema"], no: "1. aralık aorttan değil, truncus costocervicalis'ten gelir!" },
    { id: "arteria intercostalis posterior secunda", sys: "arter", reg: "Toraks", up: ["arteria intercostalis suprema"], no: "2. aralık aorttan değil, truncus costocervicalis'ten gelir!" },

    { id: "arteria axillaris", sys: "arter", reg: "Üst Ekstremite", up: ["arteria subclavia"], comp: "1. costa dış kenarı → m. teres major alt kenarı; plexus brachialis fasciculus'ları ile çevrili; m. pectoralis minor 3 parçaya ayırır", no: "6 dal verir: 1. parça (1: thoracica sup), 2. parça (2: thoracoacromialis, thoracica lat), 3. parça (3: subscapularis, circumflexa humeri ant/post)." },
    { id: "arteria thoracica superior", sys: "arter", reg: "Üst Ekstremite", up: ["arteria axillaris"], no: "A. axillaris 1. parçasının tek dalı." },
    { id: "arteria thoracoacromialis", sys: "arter", reg: "Üst Ekstremite", up: ["arteria axillaris"], comp: "Fascia clavipectoralis'i deler", no: "2. parça dalı; pektoral, akromiyal, klaviküler ve deltoid dallara ayrılır." },
    { id: "arteria thoracica lateralis", sys: "arter", reg: "Üst Ekstremite", up: ["arteria axillaris"], comp: "M. serratus anterior üzerinde n. thoracicus longus ile seyreder", no: "2. parça dalı; lateral meme ve göğüs yan duvarını besler." },
    { id: "arteria subscapularis", sys: "arter", reg: "Üst Ekstremite", up: ["arteria axillaris"], no: "A. axillaris'in en kalın dalı (3. parça); a. circumflexa scapulae ve a. thoracodorsalis'e ayrılır." },
    { id: "arteria circumflexa scapulae", sys: "arter", reg: "Üst Ekstremite", up: ["arteria subscapularis"], comp: "Spatium axillare mediale (omoz üçgeni) içinden geçer", anast: ["arteria suprascapularis", "arteria dorsalis scapulae"], no: "Skapula kollateral anastomozunun ana unsurudur." },
    { id: "arteria thoracodorsalis", sys: "arter", reg: "Üst Ekstremite", up: ["arteria subscapularis"], comp: "N. thoracodorsalis ile birlikte m. latissimus dorsi'ye gider", no: "M. latissimus dorsi flebinde önemlidir." },
    { id: "arteria circumflexa humeri anterior", sys: "arter", reg: "Üst Ekstremite", up: ["arteria axillaris"], comp: "Humerus cerrahi boynu önünden geçer", no: "İnce olan humeri sirkumfleks dalıdır." },
    { id: "arteria circumflexa humeri posterior", sys: "arter", reg: "Üst Ekstremite", up: ["arteria axillaris"], comp: "Spatium axillare laterale (quadrangular boşluk) içinden nervus axillaris ile geçer", no: "Kalın dal; humerus cerrahi boynu kırıklarında yaralanma riski taşır." },

    { id: "arteria brachialis", sys: "arter", reg: "Üst Ekstremite", up: ["arteria axillaris"], comp: "M. teres major alt kenarında başlar, fossa cubitalis'te (radius boynu hizası) a. radialis ve a. ulnaris'e ayrılır; n. medianus ile komşu", no: "Kolda tansiyon ölçülen ana damar. Derin ve kollateral dallar verir." },
    { id: "arteria profunda brachii", sys: "arter", reg: "Üst Ekstremite", up: ["arteria brachialis"], comp: "Sulcus nervi radialis içinde nervus radialis ile birlikte humerus arkasını dolanır", anast: ["arteria recurrens radialis"], no: "A. brachialis'in ilk ve en kalın dalı; humerus gövde kırıklarında tehlikededir." },
    { id: "arteria collateralis radialis", sys: "arter", reg: "Üst Ekstremite", up: ["arteria profunda brachii"], comp: "Epicondylus lateralis önü", anast: ["arteria recurrens radialis"], no: "Dirsek lateral anastomozuna katılır." },
    { id: "arteria collateralis media", sys: "arter", reg: "Üst Ekstremite", up: ["arteria profunda brachii"], anast: ["arteria interossea recurrens"], no: "Dirsek arka yüzü anastomozuna katılır." },
    { id: "arteria collateralis ulnaris superior", sys: "arter", reg: "Üst Ekstremite", up: ["arteria brachialis"], comp: "Nervus ulnaris ile birlikte epicondylus medialis arkasından geçer", anast: ["arteria recurrens ulnaris posterior"], no: "Dirsek medial kollateral dalı." },
    { id: "arteria collateralis ulnaris inferior", sys: "arter", reg: "Üst Ekstremite", up: ["arteria brachialis"], anast: ["arteria recurrens ulnaris anterior"], no: "Epicondylus medialis önünden geçerek anastomoz yapar." },

    { id: "arteria radialis", sys: "arter", reg: "Üst Ekstremite", up: ["arteria brachialis"], comp: "Önkol lateralinde; bilekte m. flexor carpi radialis ile m. brachioradialis arasında (nabız oluğu), sonra fovea radialis (enfiye çukuru) tabanından geçer", no: "A. brachialis'in ince ancak doğrusal devam eden uç dalı; elde arcus palmaris profundus'un ana oluşturucusudur." },
    { id: "arteria recurrens radialis", sys: "arter", reg: "Üst Ekstremite", up: ["arteria radialis"], anast: ["arteria collateralis radialis", "arteria profunda brachii"], no: "Yukarı doğru dönüp a. collateralis radialis ile anastomoz yapar." },
    { id: "ramus palmaris superficialis arteriae radialis", sys: "arter", reg: "Üst Ekstremite", up: ["arteria radialis"], anast: ["arcus palmaris superficialis"], no: "Arcus palmaris superficialis'in tamamlanmasına katılır." },
    { id: "arcus palmaris profundus", sys: "arter", reg: "Üst Ekstremite", up: ["arteria radialis", "arteria ulnaris"], comp: "Ramus profundus nervi ulnaris ile birlikte metakarp bazisleri önünde", anast: ["arcus palmaris superficialis"], no: "Esas olarak a. radialis'in devamı olup a. ulnaris'in derin dalıyla kapanır." },

    { id: "arteria ulnaris", sys: "arter", reg: "Üst Ekstremite", up: ["arteria brachialis"], comp: "N. ulnaris ile birlikte canalis ulnaris (Guyon kanalı) içinden geçer", no: "A. brachialis'in kalın uç dalı; elde arcus palmaris superficialis'in ana oluşturucusudur." },
    { id: "arteria recurrens ulnaris anterior et posterior", sys: "arter", reg: "Üst Ekstremite", up: ["arteria ulnaris"], aliases: ["arteria recurrens ulnaris", "arteria recurrens ulnaris anterior", "arteria recurrens ulnaris posterior"], anast: ["arteria collateralis ulnaris inferior", "arteria collateralis ulnaris superior"], no: "Dirsek medial kollateral anastomozuna katılırlar." },
    { id: "arteria interossea communis", sys: "arter", reg: "Üst Ekstremite", up: ["arteria ulnaris"], no: "A. ulnaris'in kısa kalın dalı; membrana interossea önünde/arkasında anterior ve posterior dallara ayrılır." },
    { id: "arteria interossea anterior", sys: "arter", reg: "Üst Ekstremite", up: ["arteria interossea communis"], comp: "Nervus interosseus antebrachii anterior ile birlikte membrana interossea antebrachii önünde seyreder", no: "Önkol ön derin fleksör kaslarını besler." },
    { id: "arteria interossea posterior", sys: "arter", reg: "Üst Ekstremite", up: ["arteria interossea communis"], comp: "Membrana interossea üst kenarından arkaya geçer", no: "Önkol arka (ekstansör) kompartmanı besler." },
    { id: "arteria comitans nervi mediani", sys: "arter", reg: "Üst Ekstremite", up: ["arteria interossea anterior"], no: "N. medianus'a eşlik eden embriyolojik kalıntı arter (varyasyon)." },
    { id: "arcus palmaris superficialis", sys: "arter", reg: "Üst Ekstremite", up: ["arteria ulnaris", "ramus palmaris superficialis arteriae radialis"], comp: "Aponeurosis palmaris hemen altında", anast: ["arcus palmaris profundus"], no: "Esas olarak a. ulnaris tarafından oluşturulur." },
    { id: "arteriae digitales palmares communes", sys: "arter", reg: "Üst Ekstremite", up: ["arcus palmaris superficialis"], no: "Arcus palmaris superficialis'ten çıkıp ikiye ayrılarak parmaklara dağılır." },
    { id: "arteriae digitales palmares propriae", sys: "arter", reg: "Üst Ekstremite", up: ["arteriae digitales palmares communes"], no: "Parmakların yan kenarları boyunca seyreden terminal arterler." },

    // ==================== THORACIC AORTA BRANCHES ====================
    { id: "arteria intercostalis posterior", sys: "arter", reg: "Toraks", up: ["aorta thoracica"], aliases: ["arteriae intercostales posteriores"], comp: "Sulcus costae içinde yukarıdan aşağı V-A-N (Vena, Arteria, Nervus) sıralamasıyla seyreder", anast: ["arteriae intercostales anteriores"], no: "3–11. posterior interkostal arterler ve subkostal arter doğrudan aorta thoracica'dan çıkar (1 ve 2 truncus costocervicalis'ten)." },

    // ==================== ABDOMINAL AORTA BRANCHES ====================
    { id: "arteria phrenica inferior", sys: "arter", reg: "Abdomen", up: ["aorta abdominalis"], aliases: ["arteria phrenica inferior sinistra"], no: "Aorta abdominalis'in ilk çift viseral dalıdır (T12); üst suprarenal arterleri verir." },
    { id: "truncus coeliacus", sys: "arter", reg: "Abdomen", up: ["aorta abdominalis"], aliases: ["plexus coeliacus"], comp: "T12 seviyesi, pancreas üst kenarı, lig. arcuatum medianum altı", no: "Ön barsak (foregut) arteri. 3 ana dalı: a. gastrica sinistra, a. splenica, a. hepatica communis." },
    { id: "arteria gastrica sinistra", sys: "arter", reg: "Abdomen", up: ["truncus coeliacus"], comp: "Plica gastropancreatica içinde curvatura minor gastris boyunca seyreder", anast: ["arteria gastrica dextra"], no: "Truncus coeliacus'un en ince dalı; rami oesophageales'i verir ve a. gastrica dextra ile anastomoz yapar." },
    { id: "rami oesophageales", sys: "arter", reg: "Abdomen", up: ["arteria gastrica sinistra"], aliases: ["rami oesophageales arteriae gastricae sinistrae"], no: "Özofagus alt ucunu besler." },
    { id: "arteria splenica", sys: "arter", reg: "Abdomen", up: ["truncus coeliacus"], aliases: ["arteria lienalis"], comp: "Pancreas üst kenarı boyunca çok kıvrımlı seyreder; lig. splenorenale içinde hilusa girer", no: "Truncus coeliacus'un en kalın ve kıvrımlı dalı." },
    { id: "arteria pancreatica magna", sys: "arter", reg: "Abdomen", up: ["arteria splenica"], aliases: ["rami pancreatici"], no: "Pankreas gövde/kuyruğunu besler." },
    { id: "arteriae gastricae breves", sys: "arter", reg: "Abdomen", up: ["arteria splenica"], comp: "Lig. gastrosplenica içinde fundus gastricus'a gider", no: "Mide fundusunu besler." },
    { id: "arteria gastrica posterior", sys: "arter", reg: "Abdomen", up: ["arteria splenica"], no: "Mide arka duvarına gider." },
    { id: "arteria gastroomentalis sinistra", sys: "arter", reg: "Abdomen", up: ["arteria splenica"], aliases: ["arteria gastroepiploica sinistra"], comp: "Lig. gastrosplenica ve lig. gastrocolicum içinde curvatura major boyunca seyreder", anast: ["arteria gastroomentalis dextra"], no: "Curvatura major'da sağ taraftaki eşiyle anastomoz yapar." },

    { id: "arteria hepatica communis", sys: "arter", reg: "Abdomen", up: ["truncus coeliacus"], comp: "Pancreas başı üstünden sağa doğru ilerler; iki uç dala ayrılır", no: "A. hepatica propria ve a. gastroduodenalis'e ayrılır." },
    { id: "arteria hepatica propria", sys: "arter", reg: "Abdomen", up: ["arteria hepatica communis"], comp: "Lig. hepatoduodenale (Portal Triad: solda a. hepatica propria, sağda ductus choledochus, arkada vena portae hepatis) içinde", no: "A. gastrica dextra'yı verdikten sonra sağ ve sol hepatik dallara ayrılır." },
    { id: "arteria gastrica dextra", sys: "arter", reg: "Abdomen", up: ["arteria hepatica propria"], comp: "Omentum minus içinde curvatura minor boyunca ilerler", anast: ["arteria gastrica sinistra"], no: "Genelde a. hepatica propria'dan çıkar ve a. gastrica sinistra ile anastomoz yapar." },
    { id: "arteria hepatica dextra", sys: "arter", reg: "Abdomen", up: ["arteria hepatica propria"], aliases: ["ramus dexter arteriae hepaticae propriae"], comp: "Genellikle ductus hepaticus communis arkasından geçer", no: "Karaciğer sağ lobunu besler ve a. cystica'yı verir." },
    { id: "arteria hepatica sinistra", sys: "arter", reg: "Abdomen", up: ["arteria hepatica propria"], aliases: ["ramus sinister arteriae hepaticae propriae"], no: "Karaciğer sol lobunu besler." },
    { id: "arteria cystica", sys: "arter", reg: "Abdomen", up: ["arteria hepatica dextra"], comp: "Trigonum cystohepaticum (Calot üçgeni: alt kenar ductus cysticus, medial ductus hepaticus communis, üst kenar hepar) içinde bulunur", no: "Safra kesesini besler; kolesistektomide bağlanan kritik damar." },
    { id: "arteria gastroduodenalis", sys: "arter", reg: "Abdomen", up: ["arteria hepatica communis"], comp: "Bulbus duodeni'nin (pars superior duodeni) tam arkasından aşağı iner! Arka duvar ülser kanamalarının başlıca sebebi", no: "A. gastroomentalis dextra ve a. pancreaticoduodenalis superior'a ayrılır." },
    { id: "arteria supraduodenalis", sys: "arter", reg: "Abdomen", up: ["arteria gastroduodenalis"], no: "Duodenum üst kısmını besler." },
    { id: "arteria pancreaticoduodenalis superior", sys: "arter", reg: "Abdomen", up: ["arteria gastroduodenalis"], anast: ["arteria pancreaticoduodenalis inferior"], no: "Truncus coeliacus ile a. mesenterica superior arasındaki en önemli anastomoz halkası." },
    { id: "arteria gastroomentalis dextra", sys: "arter", reg: "Abdomen", up: ["arteria gastroduodenalis"], aliases: ["arteria gastroepiploica dextra"], comp: "Lig. gastrocolicum içinde curvatura major boyunca seyreder", anast: ["arteria gastroomentalis sinistra"], no: "Curvatura major boyunca sola ilerleyip sol eşiyle birleşir." },

    { id: "arteria mesenterica superior", sys: "arter", reg: "Abdomen", up: ["aorta abdominalis"], aliases: ["rami arteriae mesentericae superioris"], comp: "L1 seviyesi; pancreas boynu arkasından çıkıp processus uncinatus ve duodenum 3. parçasının (pars horizontalis) ÖNÜNDEN geçer (Fındıkkıran/Nutcracker sendromu v. renalis sinistra sıkışması!)", no: "Orta barsak (midgut) arteri: duodenum alt kısmı → colon transversum sağ 2/3'ünü besler." },
    { id: "arteria pancreaticoduodenalis inferior", sys: "arter", reg: "Abdomen", up: ["arteria mesenterica superior"], anast: ["arteria pancreaticoduodenalis superior"], no: "SMA'nın ilk dalı; pankreas başı ve duodenumu besler." },
    { id: "arteriae jejunales", sys: "arter", reg: "Abdomen", up: ["arteria mesenterica superior"], aliases: ["arteriae jejunales et ileales", "arteriae arcuatae", "arteriae rectae"], no: "SMA'nın sol tarafından çıkar; az arkus, uzun vasa recta içerir." },
    { id: "arteriae ileales", sys: "arter", reg: "Abdomen", up: ["arteria mesenterica superior"], aliases: ["arteriae ileales et jejunales"], no: "Çok katlı arkus (arteriae arcuatae) ve kısa vasa recta oluşturur." },
    { id: "arteria colica media", sys: "arter", reg: "Abdomen", up: ["arteria mesenterica superior"], comp: "Mesocolon transversum içinde ilerler", anast: ["arteria colica sinistra", "arcus riolani"], no: "Colon transversum'u besler ve sol kolik arterle anastomoz yapar." },
    { id: "arteria colica dextra", sys: "arter", reg: "Abdomen", up: ["arteria mesenterica superior"], comp: "Retroperitoneal; sağ üreter ve gonadal damarların önünden geçer", no: "Colon ascendens'i besler." },
    { id: "arteria ileocolica", sys: "arter", reg: "Abdomen", up: ["arteria mesenterica superior"], no: "SMA'nın sağ alt uç dalı; çekum, distal ileum ve a. appendicularis'i verir." },
    { id: "arteria appendicularis", sys: "arter", reg: "Abdomen", up: ["arteria ileocolica"], comp: "Mesoappendix serbest kenarında ilerler (tek end-arter; apandisitte tromboza açık)", no: "Appendix vermiformis'i besler." },

    { id: "arteria suprarenalis", sys: "arter", reg: "Abdomen", up: ["aorta abdominalis"], aliases: ["arteria suprarenalis media"], no: "L1 hizasında doğrudan aorta'dan çıkar (superior phrenica inf'ten, inferior renalis'ten gelir)." },
    { id: "arteria renalis", sys: "arter", reg: "Abdomen", up: ["aorta abdominalis"], aliases: ["arteria renalis sinistra", "arteria renalis dextra", "arteria renalis inferior"], comp: "L1-L2 arası; sağ arteria renalis VCI'ın arkasından geçer ve daha uzundur; hilusta v. renalis en önde, arter ortada, pelvis renalis arkadadır", no: "Böbrekleri besler ve a. suprarenalis inferior'u verir." },
    { id: "arteria ovarica dextra", sys: "arter", reg: "Abdomen", up: ["aorta abdominalis"], aliases: ["arteria ovarica", "arteria testicularis"], comp: "L2 seviyesinde aorttan çıkar, m. psoas major üzerinde ve üreterin ÖNÜNDEN geçerek pelvise iner", no: "Her iki tarafta gonadal arter doğrudan aorta abdominalis'ten çıkar!" },

    { id: "arteria mesenterica inferior", sys: "arter", reg: "Abdomen", up: ["aorta abdominalis"], comp: "L3 seviyesi, duodenum 3. parçası altı; sola yönelir", anast: ["arcus riolani", "arteria marginalis coli"], no: "Arka barsak (hindgut) arteri: colon transversum sol 1/3'ünden üst rektuma kadar besler." },
    { id: "arteria colica sinistra", sys: "arter", reg: "Abdomen", up: ["arteria mesenterica inferior"], anast: ["arteria colica media", "arcus riolani"], no: "Colon descendens ve flexura coli sinistra'yı besler (Arcus Riolani üzerinden SMA ile birleşir)." },
    { id: "arteriae sigmoideae", sys: "arter", reg: "Abdomen", up: ["arteria mesenterica inferior"], aliases: ["arteria sigmoidea"], comp: "Mesocolon sigmoideum içinde", no: "Colon sigmoideum'u besler." },
    { id: "arteria rectalis superior", sys: "arter", reg: "Abdomen", up: ["arteria mesenterica inferior"], aliases: ["arteriae rectales superiores"], comp: "S3 hizasına kadar rektum arkasından iner", anast: ["arteria rectalis media", "arteria rectalis inferior"], no: "IMA'nın devam eden uç dalıdır; orta ve alt rektal arterlerle anastomoz yapar." },

    // ==================== PELVIS ARTERIES ====================
    { id: "arteria iliaca communis", sys: "arter", reg: "Pelvis", up: ["aorta abdominalis"], aliases: ["arteria iliaca communis dextra", "arteria iliaca communis sinistra"], comp: "L4 bifurcatio aortae'da başlar; articulatio sacroiliaca önünde ikiye ayrılır; üreter tam ayrım noktasının önünden çaprazlar", no: "A. iliaca interna ve externa'ya ayrılır." },
    { id: "arteria iliaca interna", sys: "arter", reg: "Pelvis", up: ["arteria iliaca communis"], comp: "Büyük siyatik çentik üst kenarı hizasında anterior ve posterior gövdeye ayrılır", no: "Pelvis organlarını, perineyi ve gluteal bölgeyi besler." },
    { id: "truncus posterior arteriae iliacae internae", sys: "arter", reg: "Pelvis", up: ["arteria iliaca interna"], no: "3 paryetal dal verir: a. iliolumbalis, aa. sacrales laterales, a. glutea superior." },
    { id: "arteria iliolumbalis", sys: "arter", reg: "Pelvis", up: ["truncus posterior arteriae iliacae internae"], comp: "Truncus lumbosacralis arkasından yukarı döner", no: "M. iliopsoas ve bel bölgesine gider." },
    { id: "arteria sacralis lateralis", sys: "arter", reg: "Pelvis", up: ["truncus posterior arteriae iliacae internae"], aliases: ["arteriae sacrales laterales"], comp: "Foramina sacralia anteriora içine girer", no: "Sakrum ve kanalı besler." },
    { id: "arteria glutea superior", sys: "arter", reg: "Pelvis", up: ["truncus posterior arteriae iliacae internae"], comp: "Foramen ischiadicum majus'ta m. piriformis'in ÜSTÜNDEN (foramen suprapiriforme) n. gluteus superior ile geçer", no: "Truncus posterior'un en kalın devam eden dalıdır." },

    { id: "truncus anterior arteriae iliacae internae", sys: "arter", reg: "Pelvis", up: ["arteria iliaca interna"], no: "Pelvis organları, obturator bölge ve perineyi besleyen viseral + paryetal dalları verir." },
    { id: "arteria umbilicalis", sys: "arter", reg: "Pelvis", up: ["truncus anterior arteriae iliacae internae"], aliases: ["chorda arteriae umbilicalis"], comp: "Proksimali açık olup aa. vesicales superiores'i verir; distali kapanıp lig. umbilicale mediale olur", no: "Fetal dolaşımın en büyük pelvik dalı; yetişkinde üst mesane arterlerini verir." },
    { id: "arteriae vesicales superiores", sys: "arter", reg: "Pelvis", up: ["arteria umbilicalis"], aliases: ["rami arteriae vesicalis superioris"], no: "Mesane üst kısmını besler." },
    { id: "arteria obturatoria", sys: "arter", reg: "Pelvis", up: ["truncus anterior arteriae iliacae internae"], comp: "Canalis obturatorius'tan nervus obturatorius ile birlikte geçer", anast: ["arteria epigastrica inferior"], no: "%20-30 kişide a. epigastrica inferior'dan aberrant dal alabilir (Corona mortis!)." },
    { id: "arteria vesicalis inferior", sys: "arter", reg: "Pelvis", up: ["truncus anterior arteriae iliacae internae"], no: "Erkekte mesane tabanı, prostat ve veziküla seminalisi besler (kadında yerini ağırlıklı olarak a. vaginalis alır)." },
    { id: "arteria ductus deferentis", sys: "arter", reg: "Pelvis", up: ["arteria umbilicalis", "arteria vesicalis inferior"], comp: "Funiculus spermaticus içinde ductus deferens'e eşlik eder", no: "Testis/duktus deferens için kollateral beslenme sağlar." },
    { id: "arteria uterina", sys: "arter", reg: "Pelvis", up: ["truncus anterior arteriae iliacae internae"], comp: "Lig. cardinale tabanında ÜRETERİN ÖNÜNDEN/ÜSTÜNDEN geçer ('Su köprünün altından geçer')", no: "Uterus ve üst vajinayı besler; histerektomide üretere dikkat!" },
    { id: "arteria rectalis media", sys: "arter", reg: "Pelvis", up: ["truncus anterior arteriae iliacae internae"], anast: ["arteria rectalis superior", "arteria rectalis inferior"], no: "Rektum orta kısmını besler ve portokaval anastomoz halkasına katılır." },
    { id: "arteria glutea inferior", sys: "arter", reg: "Pelvis", up: ["truncus anterior arteriae iliacae internae"], comp: "Foramen infrapiriforme'den m. piriformis altından n. gluteus inferior ile geçer", no: "M. gluteus maximus'u besler." },
    { id: "arteria pudenda interna", sys: "arter", reg: "Pelvis", up: ["truncus anterior arteriae iliacae internae"], comp: "Foramen infrapiriforme'den çıkar → spina ischiadica etrafından döner → foramen ischiadicum minus'tan girer → Canalis pudendalis (Alcock kanalı) içinde n. pudendus ile seyreder", no: "Perine ve dış genitalyanın ana arteri." },
    { id: "arteria rectalis inferior", sys: "arter", reg: "Pelvis", up: ["arteria pudenda interna"], comp: "Fossa ischioanalis'ten geçer", anast: ["arteria rectalis media", "arteria rectalis superior"], no: "Canalis analis'i (linea pectinata altını) besler." },
    { id: "arteria perinealis", sys: "arter", reg: "Pelvis", up: ["arteria pudenda interna"], no: "Perineal kasları ve skrotum/labium arka kısmını besler." },
    { id: "arteria profunda penis", sys: "arter", reg: "Pelvis", up: ["arteria pudenda interna"], no: "Corpus cavernosum penis içinde ereksiyon sağlayan arter." },
    { id: "arteria dorsalis penis", sys: "arter", reg: "Pelvis", up: ["arteria pudenda interna"], no: "Penis sırtında n. dorsalis penis ve v. dorsalis profunda ile seyreder." },

    // ==================== EXTERNAL ILIAC & LOWER LIMB ====================
    { id: "arteria iliaca externa", sys: "arter", reg: "Alt Ekstremite", up: ["arteria iliaca communis"], comp: "M. psoas major medial kenarı boyunca ilerler; lig. inguinale altından geçince a. femoralis adını alır", no: "Alt ekstremiteye giden ana devam damarı. Geçmeden önce 2 dal verir: a. epigastrica inferior ve a. circumflexa ilium profunda." },
    { id: "arteria epigastrica inferior", sys: "arter", reg: "Abdomen", up: ["arteria iliaca externa"], comp: "Anulus inguinalis profundus'un MEDİAL kenarını (direkt vs indirekt kasık fıtığı sınırı!) oluşturur, plica umbilicalis lateralis içinde yukarı çıkıp rektus kılıfına girer", anast: ["arteria epigastrica superior", "arteria obturatoria"], no: "Hesselbach üçgeni (trigonum inguinale) lateral sınırı! Rektus kılıfı arkasında a. epigastrica superior ile anastomoz yapar." },
    { id: "arteria circumflexa ilium profunda", sys: "arter", reg: "Pelvis", up: ["arteria iliaca externa"], comp: "Lig. inguinale'ye paralel olarak spina iliaca anterior superior'a gider", no: "İliak krest ve derin karın duvarını besler." },

    { id: "arteria femoralis", sys: "arter", reg: "Alt Ekstremite", up: ["arteria iliaca externa"], comp: "Lacuna vasorum (lig. inguinale altı) → Trigonum femorale (Lateralden mediale N-A-V-E-L: Nervus-Arteria-Vena...) → Canalis adductorius → hiatus adductorius sonrası a. poplitea olur", no: "Alt ekstremitenin ana arteri; kasıkta nabzı alınır." },
    { id: "arteria epigastrica superficialis", sys: "arter", reg: "Alt Ekstremite", up: ["arteria femoralis"], comp: "Lig. inguinale'yi önden çaprazlayıp göbeğe yükselir", no: "Yüzeyel kasık/karın derisini besler." },
    { id: "arteria circumflexa ilium superficialis", sys: "arter", reg: "Alt Ekstremite", up: ["arteria femoralis"], no: "SIAS yönünde yüzeyel ilerler." },
    { id: "arteria pudenda externa", sys: "arter", reg: "Alt Ekstremite", up: ["arteria femoralis"], no: "Dış genitalya yüzeyel bölgesini besler." },
    { id: "arteria profunda femoris", sys: "arter", reg: "Alt Ekstremite", up: ["arteria femoralis"], comp: "Trigonum femorale'de lateral/posterolateralden çıkar; m. adductor longus arkasından iner", no: "Uyluk kasları ve kalça eklemini besleyen ana kalın dal." },
    { id: "arteria circumflexa femoris lateralis", sys: "arter", reg: "Alt Ekstremite", up: ["arteria profunda femoris"], no: "Quadriceps ve büyük trokanteri besler." },
    { id: "arteria circumflexa femoris medialis", sys: "arter", reg: "Alt Ekstremite", up: ["arteria profunda femoris"], comp: "Femur başı ve boynunun ANA besleyicisi", no: "Femur boyun kırıklarında avasküler nekroz (AVN) bu damarın yırtılmasıyla olur." },
    { id: "arteriae perforantes", sys: "arter", reg: "Alt Ekstremite", up: ["arteria profunda femoris"], comp: "M. adductor magnus tutunma yerlerini delip arka uyluğa (hamstringlere) geçerler", no: "Arka uyluğu besleyen 3-4 delici dal." },
    { id: "arteria descendens genus", sys: "arter", reg: "Alt Ekstremite", up: ["arteria femoralis"], comp: "Canalis adductorius içinde hiatus öncesi ayrılır", no: "Diz eklemi çevresi anastomozuna katılır." },

    { id: "arteria poplitea", sys: "arter", reg: "Alt Ekstremite", up: ["arteria femoralis"], comp: "Fossa poplitea'nın EN DERİN ve mediale yakın yapısı (yüzeyelden derine N-V-A: n. tibialis, v. poplitea, a. poplitea)", no: "M. popliteus alt kenarında a. tibialis anterior ve truncus tibiofibularis (veya direkt posterior) dallarına ayrılır." },
    { id: "arteria tibialis anterior", sys: "arter", reg: "Alt Ekstremite", up: ["arteria poplitea"], comp: "Membrana interossea cruris üst açıklığından ön kompartmana geçer; n. fibularis profundus ile iner", no: "Bacak ön yüzünü besler; ayak bileği önünde a. dorsalis pedis olarak devam eder." },
    { id: "arteria dorsalis pedis", sys: "arter", reg: "Alt Ekstremite", up: ["arteria tibialis anterior"], comp: "M. extensor hallucis longus tendonu hemen lateralinde nabzı alınır", no: "Ayak sırtını besler ve a. plantaris profunda ile ayak tabanı arkusuna bağlanır." },
    { id: "arteria plantaris profunda", sys: "arter", reg: "Alt Ekstremite", up: ["arteria dorsalis pedis"], anast: ["arcus plantaris profundus"], no: "1. intermetatarsal aralıktan ayak tabanına inip plantar arkusa katılır." },
    { id: "truncus tibiofibularis", sys: "arter", reg: "Alt Ekstremite", up: ["arteria poplitea"], comp: "2 vena tibialis posterior ile birlikte kısa bir gövde", no: "A. tibialis posterior ve a. fibularis'e ayrılır." },
    { id: "arteria tibialis posterior", sys: "arter", reg: "Alt Ekstremite", up: ["truncus tibiofibularis", "arteria poplitea"], comp: "Malleolus medialis arkasından (tarsal tünel / Tom-Dick-and-Very-Nervous-Harry) n. tibialis ile geçer; nabzı burada alınır", no: "Bacak arka kompartmanı ve ayak tabanını (a. plantaris medialis/lateralis) besler." },
    { id: "arteria fibularis", sys: "arter", reg: "Alt Ekstremite", up: ["truncus tibiofibularis", "arteria poplitea"], aliases: ["arteria peronea"], comp: "2 vena fibularis ile birlikte fibula arkasında", no: "Bacak lateral/arka kısmını besler." },

    // ==================== PULMONARY CIRCULATION ====================
    { id: "ventriculus dexter", sys: "pulm", reg: "Pulmoner", up: [], root: true, no: "Sağ karıncık; venöz kanı truncus pulmonalis'e pompalar." },
    { id: "truncus pulmonalis", sys: "pulm", reg: "Pulmoner", up: ["ventriculus dexter"], aliases: ["valva trunci pulmonalis", "ostium trunci pulmonalis"], comp: "Aorta ascendens ön-solunda yükselip ligamentum arteriosum hizasında T4-T5'te çatallanır", no: "Küçük dolaşımın ana kökü (aorttan çıkmaz, sağ ventrikülden çıkar)." },
    { id: "arteria pulmonalis dextra", sys: "pulm", reg: "Pulmoner", up: ["truncus pulmonalis"], aliases: ["rami arteriae pulmonalis dextrae"], comp: "Aorta ascendens ve VCS arkasından sağ akciğer hilumuna girer", no: "Daha uzun ve yatay seyirlidir." },
    { id: "arteria pulmonalis sinistra", sys: "pulm", reg: "Pulmoner", up: ["truncus pulmonalis"], comp: "Bronchus principalis sinister'in ÖN-ÜSTÜNDE yer alır (eparteriyel görünüm)", no: "Sol akciğer hilumuna girer." },

    { id: "atrium sinistrum", sys: "pulm", reg: "Pulmoner", up: [], root: true, no: "Sol kulakçık; 4 adet vena pulmonalis ile oksijenlenmiş kanı alır." },
    { id: "venae pulmonales", sys: "pulm", reg: "Pulmoner", up: ["atrium sinistrum"], aliases: ["vena pulmonalis", "vena pulmonalis dextra", "vena pulmonalis dextra superior", "vena pulmonalis dextra inferior", "venae pulmonales dextrae", "vena pulmonalis sinistra", "vena pulmonalis sinistra superior", "vena pulmonalis sinistra inferior", "venae pulmonales sinistrae"], comp: "Akciğer hilumunda en önde ve en altta yer alırlar", no: "Oksijenlenmiş kanı sol atriyuma taşırlar (VCS/VCI'a dökülmez!)." },

    // ==================== CARDIAC VEINS ====================
    { id: "atrium dextrum", sys: "ven", reg: "Kalp & Aort", up: [], root: true, no: "Sağ kulakçık: Vena cava superior, vena cava inferior ve sinus coronarius buraya dökülür." },
    { id: "sinus coronarius", sys: "ven", reg: "Kalp & Aort", up: ["atrium dextrum"], aliases: ["ostium sinus coronarii", "valvula sinus coronarii"], comp: "Arka sulcus coronarius içinde uzanır; atrium dextrum'a VCI ostiumu ile tricuspid kapak arasından açılır", no: "Kalbin kendi venöz drenajının ana toplayıcısıdır." },
    { id: "vena cardiaca magna", sys: "ven", reg: "Kalp & Aort", up: ["sinus coronarius"], comp: "Ön interventriküler olukta LAD ile yukarı çıkar, sol sulcus coronarius'ta LCX ile dönüp sinus coronarius'u oluşturur", no: "Sinus coronarius'a soldan dökülen en uzun kalp veni." },
    { id: "vena cardiaca media", sys: "ven", reg: "Kalp & Aort", up: ["sinus coronarius"], comp: "Arka interventriküler olukta r. interventricularis posterior (PDA) ile beraber seyreder", no: "Sinus coronarius'un sağ ucuna yakından dökülür." },
    { id: "vena cardiaca parva", sys: "ven", reg: "Kalp & Aort", up: ["sinus coronarius"], comp: "Sağ sulcus coronarius'ta a. coronaria dextra ve r. marginalis dexter ile seyreder", no: "Sağ kenarı drene edip sinus coronarius sağ ucuna açılır." },
    { id: "vena ventriculi sinistri posterior", sys: "ven", reg: "Kalp & Aort", up: ["sinus coronarius"], aliases: ["venae ventriculi sinistri posteriores"], no: "Sol ventrikül arka yüzünü sinus coronarius'a boşaltır." },

    // ==================== SUPERIOR VENA CAVA SYSTEM ====================
    { id: "vena cava superior", sys: "ven", reg: "Baş & Boyun", up: ["atrium dextrum"], root: true, aliases: ["sulcus venae cavae superioris"], comp: "Sağ ve sol v. brachiocephalica birleşimi (sağ 1. kıkırdak kaburga arkası) → sağ 3. kıkırdak kaburga düzeyinde atrium dextrum'a açılır; açılmadan hemen önce v. azygos dökülür", no: "Baş, boyun, üst ekstremite ve toraks duvarının tüm venöz kanını toplar." },
    { id: "vena brachiocephalica", sys: "ven", reg: "Baş & Boyun", up: ["vena cava superior"], aliases: ["vena brachiocephalica dextra", "vena brachiocephalica sinistra", "angulus venosus"], comp: "Angulus venosus (Pirogoff açısı = v. jugularis interna + v. subclavia birleşimi); soldaki sağdan daha uzun olup arcus aortae üst/önünden çaprazlar", no: "Sağda ductus lymphaticus dexter, solda ductus thoracicus angulus venosus'a dökülür." },
    { id: "vena jugularis interna", sys: "ven", reg: "Baş & Boyun", up: ["vena brachiocephalica"], comp: "Foramen jugulare'de başlar; vagina carotica içinde a. carotis ve n. vagus ile aşağı iner", no: "Beyin (sinus sigmoideus devamı), yüz ve boyun derin venlerini toplar." },
    { id: "vena facialis communis", sys: "ven", reg: "Baş & Boyun", up: ["vena jugularis interna"], comp: "Trigonum caroticum içinde v. jugularis interna'ya dökülür", no: "Vena facialis + ramus anterior venae retromandibularis birleşiminden oluşur!" },
    { id: "vena facialis", sys: "ven", reg: "Baş & Boyun", up: ["vena facialis communis"], no: "Göz iç köşesinden (v. angularis) başlar, v. facialis communis üzerinden v. jugularis interna'ya akar." },
    { id: "vena angularis", sys: "ven", reg: "Baş & Boyun", up: ["vena facialis"], comp: "V. ophthalmica superior aracılığıyla SINUS CAVERNOSUS ile kapakçıksız bağlantılıdır (Tehlikeli yüz üçgeni!)", no: "Burun/üst dudak enfeksiyonlarının kavernöz sinüse yayılma yolu." },
    { id: "vena retromandibularis", sys: "ven", reg: "Baş & Boyun", up: ["vena facialis communis", "vena jugularis externa"], comp: "Glandula parotidea içinde yüzeyelden derine: n. facialis → v. retromandibularis → a. carotis externa", no: "İki dala ayrılır: ön dal v. facialis communis'e (→ VJI), arka dal v. auricularis posterior ile birleşip v. jugularis externa'ya dökülür!" },
    { id: "ramus anterior venae retromandibularis", sys: "ven", reg: "Baş & Boyun", up: ["vena facialis communis"], no: "V. facialis ile birleşip v. facialis communis → v. jugularis interna yolunu izler." },
    { id: "ramus posterior venae retromandibularis", sys: "ven", reg: "Baş & Boyun", up: ["vena jugularis externa"], no: "V. auricularis posterior ile birleşerek v. jugularis externa'yı oluşturur (sınavda ★★★ favorisi!)." },
    { id: "vena temporalis superficialis", sys: "ven", reg: "Baş & Boyun", up: ["vena retromandibularis"], no: "Parotiste v. maxillaris ile birleşip v. retromandibularis'i kurar." },
    { id: "vena maxillaris", sys: "ven", reg: "Baş & Boyun", up: ["vena retromandibularis"], no: "Plexus pterygoideus'tan gelip v. retromandibularis'i kurar." },
    { id: "vena auricularis posterior", sys: "ven", reg: "Baş & Boyun", up: ["vena jugularis externa"], no: "Ramus posterior v. retromandibularis ile birleşip v. jugularis externa'yı oluşturur." },

    { id: "vena subclavia", sys: "ven", reg: "Üst Ekstremite", up: ["vena brachiocephalica"], comp: "M. scalenus anterior'un ÖNÜNDEN geçer (arteri ise arkasındadır!); klavikula arkası", no: "Üst ekstremite ve dış boyun venlerini v. brachiocephalica'ya (angulus venosus) taşır." },
    { id: "vena jugularis externa", sys: "ven", reg: "Baş & Boyun", up: ["vena subclavia"], comp: "M. sternocleidomastoideus'un dış yüzünü çaprazlar (platisma altı); çoğunlukla v. subclavia'ya dökülür", no: "Klinik muayenede boyunda dolgunluğu görülen yüzeyel ven." },
    { id: "vena jugularis anterior", sys: "ven", reg: "Baş & Boyun", up: ["vena jugularis externa", "vena subclavia"], comp: "İki tarafın veni jugulumda arcus venosus jugularis ile birleşir", no: "V. jugularis externa veya doğrudan v. subclavia'ya dökülür." },

    // ==================== UPPER LIMB VEINS ====================
    { id: "vena axillaris", sys: "ven", reg: "Üst Ekstremite", up: ["vena subclavia"], comp: "M. teres major alt kenarında v. basilica + vv. brachiales birleşimiyle oluşur; 1. kaburgada v. subclavia olur", no: "Üst ekstremitenin derin ve yüzeyel venlerini toplar." },
    { id: "venae brachiales", sys: "ven", reg: "Üst Ekstremite", up: ["vena axillaris"], comp: "Arteria brachialis'e eşlik eden 2 derin yandaş ven (venae comitantes)", no: "M. teres major hizasında v. basilica ile birleşip v. axillaris'i oluşturur." },
    { id: "vena basilica", sys: "ven", reg: "Üst Ekstremite", up: ["vena axillaris"], aliases: ["vena basilica antebrachii"], comp: "Önkol ve kol MEDİAL kenarı boyunca seyreder, fascia brachii'yi yarıp v. axillaris'e (veya brachial'e) katılır", no: "Kolda derin fasyayı delen kalın yüzeyel ven." },
    { id: "vena cephalica", sys: "ven", reg: "Üst Ekstremite", up: ["vena axillaris", "vena subclavia"], aliases: ["vena cephalica antebrachii"], comp: "Önkol LATERAL kenarı → sulcus deltopectoralis (trigonum clavipectorale'den geçip derinleşir) → v. axillaris", no: "Deltopektoral olukta seyreden ana lateral yüzeyel ven." },
    { id: "vena mediana cubiti", sys: "ven", reg: "Üst Ekstremite", up: ["vena basilica"], comp: "Fossa cubitalis'te aponeurosis bicipitalis (lacertus fibrosus) ÜZERİNDE seyreder (altında a. brachialis + n. medianus korunur!)", no: "Venöz kan alma ve IV girişimde en sık kullanılan ven; v. cephalica'dan v. basilica'ya çapraz geçer." },
    { id: "vena mediana antebrachii", sys: "ven", reg: "Üst Ekstremite", up: ["vena mediana cubiti", "vena basilica"], no: "Önkol ön yüzünün ortasından yukarı çıkar." },

    // ==================== THORACIC WALL / AZYGOS SYSTEM ====================
    { id: "vena azygos", sys: "ven", reg: "Toraks", up: ["vena cava superior"], aliases: ["arcus venae azygos", "sulcus arcus venae azygos", "sulcus venae azygos"], comp: "Sağda v. subcostalis + v. lumbalis ascendens dextra birleşiminden oluşur; hiatus aorticus'tan (T12) geçer; T4'te sağ bronchus principalis üstünden kavis (arcus) yapıp VCS arka yüzüne açılır", anast: ["vena cava inferior"], no: "VCS ile VCI arasındaki ana kavokaval anastomoz köprüsüdür! Tıkanıklıkta hayat kurtarıcı şant sağlar." },
    { id: "vena intercostalis superior dextra", sys: "ven", reg: "Toraks", up: ["vena azygos"], no: "Sağ 2-4. arka interkostal venleri toplayıp v. azygos'a döker (1. aralık direkt brachiocephalica'ya)." },
    { id: "vena intercostalis superior sinistra", sys: "ven", reg: "Toraks", up: ["vena brachiocephalica"], aliases: ["vena intercostalis superior"], comp: "Arcus aortae solundan (n. vagus ve n. phrenicus arasından) geçer", no: "Sol 2-4. arka interkostal venleri v. brachiocephalica sinistra'ya döker." },
    { id: "vena intercostalis posterior", sys: "ven", reg: "Toraks", up: ["vena azygos", "vena hemiazygos", "vena hemiazygos accessoria"], aliases: ["venae intercostales posteriores"], comp: "Sulcus costae içinde en üstte (V-A-N) yer alır", no: "Sağdakiler v. azygos'a, soldakiler v. hemiazygos / hemiazygos accessoria üzerinden v. azygos'a akar." },
    { id: "vena hemiazygos", sys: "ven", reg: "Toraks", up: ["vena azygos"], comp: "Sol v. lumbalis ascendens + v. subcostalis sinistra'dan oluşur; T8-T9 hizasında omurgayı sağa çaprazlayıp v. azygos'a dökülür", no: "Sol alt (9–11.) interkostal venleri toplar." },
    { id: "vena hemiazygos accessoria", sys: "ven", reg: "Toraks", up: ["vena azygos"], comp: "T7-T8 hizasında sağa çaprazlayıp v. azygos'a dökülür", no: "Sol orta (5–8.) interkostal venleri toplar." },
    { id: "vena thoracica interna", sys: "ven", reg: "Toraks", up: ["vena brachiocephalica"], no: "Göğüs ön duvarı ve üst karın venlerini v. brachiocephalica'ya boşaltır." },
    { id: "vena thoracoepigastrica", sys: "ven", reg: "Toraks", up: ["vena axillaris"], anast: ["vena epigastrica superficialis", "vena cava inferior"], no: "Yüzeyel kavokaval anastomoz veni (v. epigastrica superficialis ↔ v. thoracica lateralis / axillaris)." },

    // ==================== INFERIOR VENA CAVA & ABDOMINAL/PELVIC/LOWER LIMB VEINS ====================
    { id: "vena cava inferior", sys: "ven", reg: "Abdomen", up: ["atrium dextrum"], root: true, aliases: ["foramen venae cavae", "sulcus venae cavae inferioris", "sulcus venae cavae", "valvula venae cavae inferioris"], comp: "L5 hizasında (aorta bifurkasyonunun hemen sağ-altı) sağ/sol v. iliaca communis birleşimiyle oluşur; T8 foramen venae cavae'den (diyafram merkez tendonu + sağ n. phrenicus!) geçer", no: "Alt ekstremite, pelvis ve karın venöz kanını sağ atriyuma taşır." },
    { id: "venae hepaticae", sys: "ven", reg: "Portal Sistem", up: ["vena cava inferior"], aliases: ["vena hepatica"], comp: "Porta hepatis'ten değil, karaciğerin arka-üst yüzünden direkt VCI'a açılırlar (sağ, orta, sol)", no: "Portal kan karaciğer sinüzoidlerinden süzüldükten sonra venöz sistemle (VCI) kalbe buradan ulaşır!" },
    { id: "vena renalis", sys: "ven", reg: "Abdomen", up: ["vena cava inferior"], aliases: ["vena renalis sinistra", "vena renalis dextra", "venae renales sinistra et dextra"], comp: "Sol vena renalis sağdan 3 kat daha UZUNDUR ve aorta abdominalis ile a. mesenterica superior arasından (Nutcracker açısı) geçer!", no: "Sol adrenal ve sol gonadal venler VCI'a değil SOL VENA RENALİS'e dökülür (yüksek sınav sorusu!)." },
    { id: "vena suprarenalis sinistra", sys: "ven", reg: "Abdomen", up: ["vena renalis"], comp: "Sol böbrek venine dik açıyla dökülür", no: "ÖNEMLİ ASİMETRİ: Sol suprarenal ven doğrudan VCI'a değil, vena renalis sinistra'ya dökülür (sağ ise direkt VCI'a!)." },
    { id: "vena ovarica dextra", sys: "ven", reg: "Abdomen", up: ["vena cava inferior"], aliases: ["vena testicularis", "vena testicularis dextra"], no: "SAĞ gonadal ven doğrudan VENA CAVA INFERIOR'a açılır!" },
    { id: "vena ovarica sinistra", sys: "ven", reg: "Abdomen", up: ["vena renalis"], aliases: ["vena testicularis sinistra"], no: "SOL gonadal ven doğrudan VCI'a değil VENA RENALİS SİNİSTRA'ya (90° açıyla) dökülür — bu yüzden sol varikosel daha sıktır!" },
    { id: "venae lumbales", sys: "ven", reg: "Abdomen", up: ["vena cava inferior"], aliases: ["vena lumbalis ascendens"], anast: ["vena azygos", "vena hemiazygos"], no: "VCI ve v. lumbalis ascendens üzerinden azygos sistemine bağlanırlar." },

    // ==================== PORTAL VENOUS SYSTEM ====================
    { id: "vena portae hepatis", sys: "portal", reg: "Portal Sistem", up: ["venae hepaticae"], comp: "L1-L2 arası pancreas boynu ARKA yüzünde v. mesenterica superior + v. splenica birleşimiyle oluşur; lig. hepatoduodenale içinde arkada seyreder", anast: ["vena cava superior", "vena cava inferior"], no: "Sindirim sistemi, dalak ve pankreastan besin yüklü kanı karaciğere taşır (oradan vv. hepaticae → VCI)." },
    { id: "vena mesenterica superior", sys: "portal", reg: "Portal Sistem", up: ["vena portae hepatis"], comp: "SMA ile birlikte pancreas boynu arkasına gider", no: "İnce barsaklar ve kalın barsağın sağ yarısını drene eder." },
    { id: "vena jejunalis", sys: "portal", reg: "Portal Sistem", up: ["vena mesenterica superior"], aliases: ["venae jejunales"], no: "Jejunumu V. mesenterica superior'a boşaltır." },
    { id: "venae ileales", sys: "portal", reg: "Portal Sistem", up: ["vena mesenterica superior"], no: "İleumu V. mesenterica superior'a boşaltır." },
    { id: "vena colica media", sys: "portal", reg: "Portal Sistem", up: ["vena mesenterica superior"], no: "Colon transversum'u boşaltır." },
    { id: "vena colica dextra", sys: "portal", reg: "Portal Sistem", up: ["vena mesenterica superior"], no: "Colon ascendens'i boşaltır." },
    { id: "vena ileocolica", sys: "portal", reg: "Portal Sistem", up: ["vena mesenterica superior"], no: "Çekum, apendiks ve distal ileumu boşaltır." },
    { id: "vena splenica", sys: "portal", reg: "Portal Sistem", up: ["vena portae hepatis"], comp: "Pancreas arkasında (arterinin altında) uzanır ve çoğunlukla v. mesenterica inferior'u alır", no: "Dalak, pankreas ve mide fundusunu drene edip VMS ile birleşerek v. portae hepatis'i kurar." },
    { id: "vena mesenterica inferior", sys: "portal", reg: "Portal Sistem", up: ["vena splenica"], comp: "Pankreas arkasından çıkarak VENA SPLENICA'ya dökülür", no: "Colon descendens, sigmoideum ve üst rektumu drene eder." },
    { id: "vena colica sinistra", sys: "portal", reg: "Portal Sistem", up: ["vena mesenterica inferior"], no: "Sol kolonu drene eder." },
    { id: "venae sigmoideae", sys: "portal", reg: "Portal Sistem", up: ["vena mesenterica inferior"], no: "Sigmoid kolonu drene eder." },
    { id: "vena rectalis superior", sys: "portal", reg: "Portal Sistem", up: ["vena mesenterica inferior"], anast: ["vena cava inferior"], no: "Üst rektumdan portal sisteme gider; orta/alt rektal venlerle (VCI) portokaval hemoroid anastomozunu yapar!" },

    // ==================== PELVIS & LOWER LIMB VEINS ====================
    { id: "vena iliaca communis", sys: "ven", reg: "Pelvis", up: ["vena cava inferior"], aliases: ["vena iliaca communis dextra", "vena iliaca communis sinistra"], comp: "Sol v. iliaca communis sağ a. iliaca communis'in arkasından geçer (May-Thurner sıkışma bölgesi)", no: "V. iliaca interna + v. iliaca externa birleşimi; L5'te sağ ve sol birleşip VCI'ı yapar." },
    { id: "vena sacralis mediana", sys: "ven", reg: "Pelvis", up: ["vena iliaca communis"], no: "Çoğunlukla sol vena iliaca communis'e dökülür." },
    { id: "vena iliaca interna", sys: "ven", reg: "Pelvis", up: ["vena iliaca communis"], no: "Pelvik pleksuslardan (prostatik, uterovajinal, rektal) gelen venleri toplar." },
    { id: "vena glutea superior", sys: "ven", reg: "Pelvis", up: ["vena iliaca interna"], no: "Gluteal bölge üst kısmını V. iliaca interna'ya boşaltır." },
    { id: "vena glutea inferior", sys: "ven", reg: "Pelvis", up: ["vena iliaca interna"], no: "Gluteal bölge alt kısmını V. iliaca interna'ya boşaltır." },
    { id: "plexus venosus prostaticus", sys: "ven", reg: "Pelvis", up: ["vena iliaca interna"], no: "Santorini pleksusu; prostat venöz kanını v. iliaca interna'ya ve vertebral pleksusa (metastaz yolu!) taşır." },

    { id: "vena iliaca externa", sys: "ven", reg: "Alt Ekstremite", up: ["vena iliaca communis"], comp: "Lig. inguinale seviyesinde v. femoralis'in devamı (arterinin medialinde!)", no: "V. epigastrica inferior ve v. circumflexa ilium profunda'yı alır." },
    { id: "vena epigastrica inferior", sys: "ven", reg: "Abdomen", up: ["vena iliaca externa"], anast: ["vena thoracica interna"], no: "A. epigastrica inferior'a eşlik edip v. iliaca externa'ya dökülür." },
    { id: "vena circumflexa ilium profunda", sys: "ven", reg: "Pelvis", up: ["vena iliaca externa"], no: "A. circumflexa ilium profunda'ya eşlik eder." },

    { id: "vena femoralis", sys: "ven", reg: "Alt Ekstremite", up: ["vena iliaca externa"], comp: "Hiatus adductorius'tan yukarı çıkınca v. poplitea'nın devamı olarak başlar; trigonum femorale'de arterin MEDİALİNDEDİR", no: "Alt ekstremitenin ana derin toplayıcı veni; hiatus saphenus'tan V. saphena magna'yı alır." },
    { id: "vena profunda femoris", sys: "ven", reg: "Alt Ekstremite", up: ["vena femoralis"], no: "Derin uyluğu v. femoralis'e boşaltır." },
    { id: "vena circumflexa femoris lateralis", sys: "ven", reg: "Alt Ekstremite", up: ["vena profunda femoris"], no: "Uyluk lateral derin venöz drenajı." },
    { id: "vena epigastrica superficialis", sys: "ven", reg: "Alt Ekstremite", up: ["vena saphena magna"], anast: ["vena thoracoepigastrica"], no: "Vena saphena magna yıldızına (hiatus saphenus öncesi) dökülür ve v. thoracoepigastrica ile anastomoz yapar." },
    { id: "vena circumflexa iliaca superficialis", sys: "ven", reg: "Alt Ekstremite", up: ["vena saphena magna"], aliases: ["vena circumflexa ilium superficialis"], no: "Hiatus saphenus öncesi Vena saphena magna'ya dökülür." },
    { id: "venae pudendae externae superficiales", sys: "ven", reg: "Alt Ekstremite", up: ["vena saphena magna"], no: "Hiatus saphenus öncesi Vena saphena magna'ya dökülür." },

    { id: "vena saphena magna", sys: "ven", reg: "Alt Ekstremite", up: ["vena femoralis"], comp: "Malleolus MEDİALİS'İN ÖNÜNDEN başlar; bacak/uyluk medialinde nervus saphenus ile seyreder → hiatus saphenus'tan geçip V. FEMORALİS'e dökülür!", no: "Vücudun EN UZUN yüzeyel veni; koroner by-pass grefti olarak sık kullanılır." },
    { id: "vena poplitea", sys: "ven", reg: "Alt Ekstremite", up: ["vena femoralis"], comp: "Fossa poplitea'da a. poplitea ile n. tibialis ARASINDA yer alır", no: "V. tibialis anterior/posterior ve V. saphena parva'yı toplar." },
    { id: "vena saphena parva", sys: "ven", reg: "Alt Ekstremite", up: ["vena poplitea"], comp: "Malleolus LATERALİS'İN ARKASINDAN başlar; baldır arka ortasında n. suralis ile çıkar → fossa poplitea'da V. POPLİTEA'ya dökülür!", no: "DİKKAT: Saphena magna V. femoralis'e, Saphena parva V. poplitea'ya dökülür!" },
    { id: "vena tibialis anterior", sys: "ven", reg: "Alt Ekstremite", up: ["vena poplitea"], aliases: ["venae tibiales anteriores"], no: "A. tibialis anterior'a eşlik eden derin çift venler." },
    { id: "vena tibialis posterior", sys: "ven", reg: "Alt Ekstremite", up: ["vena poplitea"], aliases: ["venae tibiales posteriores"], no: "Malleolus medialis arkasından yukarı çıkıp v. fibularis ile birleşerek v. poplitea'ya dökülür." },
    { id: "vena fibularis", sys: "ven", reg: "Alt Ekstremite", up: ["vena tibialis posterior"], comp: "A. fibularis'e eşlik eden 2 ven", no: "Bacak lateral/arkasını v. tibialis posterior → v. poplitea'ya boşaltır." },
    { id: "arcus venosus dorsalis pedis", sys: "ven", reg: "Alt Ekstremite", up: ["vena saphena magna", "vena saphena parva"], aliases: ["venae metatarseae dorsales", "venae digitales dorsales pedis"], no: "Ayak sırtında venöz kavis: medial ucundan v. saphena magna, lateral ucundan v. saphena parva başlar." },

    // ==================== NON-VASCULAR FLOW CHAINS (AIRWAY & BILIARY) ====================
    { id: "cavitas nasi", sys: "airway", reg: "Solunum & Safra", up: [], root: true, aliases: ["vestibulum nasi"], no: "Üst solunum yolunun başlangıcı (vestibulum nasi → limen nasi → meatuslar → choana)." },
    { id: "meatus nasi medius", sys: "airway", reg: "Solunum & Safra", up: ["cavitas nasi"], aliases: ["hiatus semilunaris", "infundibulum ethmoidale", "bulla ethmoidalis"], no: "Sinus frontalis, sinus maxillaris ve cellulae ethmoidales anteriores/mediae buraya açılır!" },
    { id: "choana", sys: "airway", reg: "Solunum & Safra", up: ["cavitas nasi"], aliases: ["apertura nasalis posterior", "pars nasalis pharyngis"], no: "Burun boşluğunu nazofarenkse bağlayan arka açıklık." },
    { id: "larynx", sys: "airway", reg: "Solunum & Safra", up: ["choana"], aliases: ["aditus laryngis", "plica vocalis", "glottis"], comp: "Membrana thyrohyoidea'dan a. + r. int. n. laryngeus superior girer; kord altı n. laryngeus recurrens", no: "Solunum ve ses üretimi; rima glottidis en dar yeridir." },
    { id: "trachea", sys: "airway", reg: "Solunum & Safra", up: ["larynx"], aliases: ["bifurcatio tracheae"], comp: "C6 → T4-T5 angulus sterni (Louis açısı) hizasında bifurcatio tracheae; arkasında özofagus", no: "Sağ ve sol ana bronşlara ayrılır." },
    { id: "bronchus principalis dexter", sys: "airway", reg: "Solunum & Safra", up: ["trachea"], comp: "Daha kısa, daha kalın ve daha dik → yabancı cisim en sık buraya kaçar!", no: "Üstünde arcus venae azygos dolanır." },
    { id: "bronchus principalis sinister", sys: "airway", reg: "Solunum & Safra", up: ["trachea"], comp: "Daha uzun, daha ince ve yatay", no: "Üstünde arcus aortae dolanır." },

    { id: "hepar", sys: "biliary", reg: "Solunum & Safra", up: [], root: true, aliases: ["lobus hepatis dexter", "lobus hepatis sinister"], no: "Safra yolları sağ ve sol hepatik kanallarla karaciğerden çıkar." },
    { id: "ductus hepaticus communis", sys: "biliary", reg: "Solunum & Safra", up: ["hepar"], aliases: ["ductus hepaticus dexter", "ductus hepaticus sinister"], comp: "Calot üçgeninin (trigonum cystohepaticum) medial sınırı", no: "Sağ + sol ductus hepaticus birleşiminden oluşur." },
    { id: "ductus cysticus", sys: "biliary", reg: "Solunum & Safra", up: ["vesica biliaris"], aliases: ["vesica biliaris"], comp: "Calot üçgeninin alt-sağ sınırı", no: "Safra kesesini ductus hepaticus communis'e bağlar." },
    { id: "ductus choledochus", sys: "biliary", reg: "Solunum & Safra", up: ["ductus hepaticus communis", "ductus cysticus"], aliases: ["papilla duodeni major"], comp: "Lig. hepatoduodenale (Portal Triad: sağda ductus choledochus, solda a. hepatica propria, arkada v. portae hepatis)", no: "Duodenum 2. parçasına (papilla duodeni major) ductus pancreaticus ile açılır." }
  ];

  // Key anatomik anastomozlar ve kollateraller
  const ANASTOMOSES = [
    { id: "elbow", title: "Dirsek Çevresi Anastomozu (Retia articulare cubiti)", nodes: ["arteria profunda brachii", "arteria collateralis radialis", "arteria recurrens radialis", "arteria collateralis ulnaris superior", "arteria collateralis ulnaris inferior", "arteria recurrens ulnaris anterior et posterior"], desc: "A. brachialis a. profunda brachii verdikten sonra bağlansa bile, kollateral ve reküren dallar önkolun kanlanmasını sürdürür." },
    { id: "scapula", title: "Skapula Çevresi Anastomozu (Subclavia ↔ Axillaris)", nodes: ["arteria suprascapularis", "arteria dorsalis scapulae", "arteria circumflexa scapulae", "arteria subscapularis"], desc: "A. subclavia ile a. axillaris arasında kritik şant; axillaris 1. parça tıkanıklığında kan skapula çevresinden kola ulaşır." },
    { id: "abd_wall", title: "Karın Ön Duvarı Anastomozu (Subclavia ↔ İliaca Externa)", nodes: ["arteria thoracica interna", "arteria epigastrica superior", "arteria epigastrica inferior", "arteria iliaca externa"], desc: "Aort koarktasyonunda veya iliofemoral tıkanıklıkta rektus kılıfı içinde üst ↔ alt akım köprüsü kurar." },
    { id: "corona_mortis", title: "Corona Mortis (Ölüm Tacı)", nodes: ["arteria epigastrica inferior", "arteria obturatoria"], desc: "Femoral/kasık fıtığı cerrahisinde lig. lacunare arkasındaki bu anormal anastomoz kesilirse ciddi kanama yapar." },
    { id: "pancreatoduodenal", title: "Truncus Coeliacus ↔ SMA Anastomozu", nodes: ["arteria gastroduodenalis", "arteria pancreaticoduodenalis superior", "arteria pancreaticoduodenalis inferior", "arteria mesenterica superior"], desc: "Pankreas başı çevresinde ön ve arka arkuslar oluşturarak foregut ile midgut'ı bağlar." },
    { id: "riolani", title: "Arcus Riolani & A. Marginalis Coli (SMA ↔ IMA)", nodes: ["arteria colica media", "arteria mesenterica superior", "arteria colica sinistra", "arteria mesenterica inferior"], desc: "Flexura coli sinistra (Griffith noktası — watershed bölgesi!) düzeyinde SMA ve IMA'yı birbirine bağlar." },
    { id: "rectal_art", title: "Rektum Arteriyel Anastomozu (IMA ↔ İliaca İnterna)", nodes: ["arteria rectalis superior", "arteria rectalis media", "arteria rectalis inferior", "arteria mesenterica inferior", "arteria pudenda interna"], desc: "Sudeck kritik noktası dahil üst, orta ve alt rektal arter halkası." },
    { id: "palmar", title: "El Ayası Çift Arkus (Radialis ↔ Ulnaris)", nodes: ["arcus palmaris superficialis", "arcus palmaris profundus", "arteria radialis", "arteria ulnaris"], desc: "Allen testi elin çift dolaşımını (arcus superficialis & profundus) kontrol eder." },
    { id: "portokaval", title: "Portokaval Anastomozlar (Portal Hipertansiyon Şantları)", nodes: ["vena portae hepatis", "vena rectalis superior", "vena azygos", "vena cava superior", "vena cava inferior"], desc: "1) Özofagus: v. gastrica sinistra ↔ vv. oesophageales (Azigos/VCS) → Özofagus varisi! 2) Rektum: v. rectalis sup ↔ media/inf (VCI) → Hemoroid. 3) Göbek: vv. paraumbilicales ↔ vv. epigastricae → Caput medusae." },
    { id: "cavocaval", title: "Kavokaval Anastomozlar (VCI ↔ VCS)", nodes: ["vena azygos", "vena hemiazygos", "venae lumbales", "vena thoracoepigastrica", "vena epigastrica superficialis", "vena cava superior", "vena cava inferior"], desc: "VCI veya VCS tıkanıklığında kan derin (azygos + lumbal) ve yüzeyel (v. thoracoepigastrica) yollarla diğer kaval sisteme döner." }
  ];

  // Kritik geçit / üçgen / komşuluk kutuları
  const LANDMARKS = [
    { key: "ligamentum hepatoduodenale", title: "Ligamentum hepatoduodenale (Portal Triad)", borders: "Omentum minus sağ serbest kenarı; foramen omentale (Winslow) ön duvarı", contents: "Solda arteria hepatica propria · Sağda ductus choledochus · Arkada vena portae hepatis" },
    { key: "trigonum cystohepaticum", title: "Trigonum cystohepaticum (Calot Üçgeni)", borders: "Üst: Hepar visseral yüzü · Medial: Ductus hepaticus communis · Alt-Sağ: Ductus cysticus", contents: "Arteria cystica (genelde a. hepatica dextra dalı) + Mascagni lenf nodu" },
    { key: "canalis ulnaris", title: "Canalis ulnaris (Guyon Kanalı)", borders: "Os pisiforme ile hamulus ossis hamati arası, lig. carpi palmare altı", contents: "Arteria ulnaris + Nervus ulnaris" },
    { key: "fossa cubitalis", title: "Fossa cubitalis", borders: "Üst: Epikondiller çizgisi · Lateral: M. brachioradialis · Medial: M. pronator teres", contents: "Medialden laterale M-B-B-R: N. medianus · A. brachialis · M. biceps tendonu · N. radialis; tavanında V. mediana cubiti" },
    { key: "fovea radialis", title: "Fovea radialis (Anatomik Enfiye Çukuru)", borders: "Lateral: Abductor pollicis longus + Extensor pollicis brevis · Medial: Extensor pollicis longus", contents: "Tabanında arteria radialis + os scaphoideum & os trapezium; tavanında v. cephalica başlangıcı" },
    { key: "trigonum caroticum", title: "Trigonum caroticum", borders: "Venter posterior m. digastrici · Venter superior m. omohyoidei · M. sternocleidomastoideus", contents: "Bifurcatio carotidis (a. carotis communis/interna/externa), v. jugularis interna, n. vagus (X), n. hypoglossus (XII), ansa cervicalis" },
    { key: "hiatus saphenus", title: "Hiatus saphenus (Fossa ovalis femoris)", borders: "Fascia lata açıklığı (margo falciformis)", contents: "Vena saphena magna v. femoralis'e dökülür + yüzeyel kasık damarları" },
    { key: "sinus transversus pericardii", title: "Sinus transversus pericardii", borders: "Ön: Aorta ascendens + Truncus pulmonalis · Arka: Vena cava superior + Atriumlar", contents: "Kalp cerrahisinde aort ve pulmoner gövdeyi klemplemek için parmak geçirilen tünel" },
    { key: "hiatus aorticus", title: "Diyafram Geçitleri (T8 · T10 · T12)", borders: "T8 Centrum tendineum · T10 Sağ krus kası · T12 Kruslar arkası (lig. arcuatum medianum)", contents: "T8 Foramen venae cavae: VCI + Sağ n. phrenicus | T10 Hiatus oesophageus: Özofagus + Nn. vagi | T12 Hiatus aorticus: Aorta + Ductus thoracicus + V. azygos" }
  ];

  // Klinik ters arama ipuçları
  const CLINICAL_TRIGGERS = [
    { kw: ["lad", "on duvar mi", "kalp krizi", "en sik tikanan"], target: "ramus interventricularis anterior", label: "LAD — Ön duvar infarktüsünün baş sorumlusu" },
    { kw: ["calot", "kolesistektomi", "safra kesesi arteri"], target: "arteria cystica", label: "Calot üçgeni içinde a. cystica" },
    { kw: ["portal triad", "hepatoduodenale", "pringle"], target: "vena portae hepatis", label: "Portal Triad (V. portae + A. hepatica propria + Ductus choledochus)" },
    { kw: ["portal hipertansiyon", "ozofagus varisi", "caput medusae", "hemoroid"], target: "vena portae hepatis", label: "Portal sistem ve portokaval anastomozlar" },
    { kw: ["guyon", "pisiforme", "hamatum"], target: "arteria ulnaris", label: "Guyon kanalı (a. + n. ulnaris)" },
    { kw: ["enfiye cukuru", "fovea radialis", "nabiz bilek"], target: "arteria radialis", label: "Fovea radialis tabanında a. radialis" },
    { kw: ["humerus kırığı", "humerus govde", "radial sinir olugu"], target: "arteria profunda brachii", label: "Sulcus nervi radialis (a. profunda brachii + n. radialis)" },
    { kw: ["humerus cerrahi boyun", "quadrangular", "axillaris"], target: "arteria circumflexa humeri posterior", label: "Spatium axillare laterale'den n. axillaris ile geçer" },
    { kw: ["femur basi", "avaskuler nekroz", "avn", "kalca kirigi"], target: "arteria circumflexa femoris medialis", label: "Femur başı ana besleyicisi" },
    { kw: ["corona mortis", "fitik kanamasi"], target: "arteria epigastrica inferior", label: "A. epigastrica inferior ↔ A. obturatoria anastomozu" },
    { kw: ["varikosel", "sol testis", "nutcracker", "findikkiran"], target: "vena ovarica sinistra", label: "Sol gonadal ven 90° açıyla v. renalis sinistra'ya dökülür" },
    { kw: ["apandisit", "appendix", "end arter"], target: "arteria appendicularis", label: "Appendix vermiformis'i besler (a. ileocolica dalı)" },
    { kw: ["griffith", "watershed", "riolani"], target: "arteria mesenterica inferior", label: "Arcus Riolani (SMA ↔ IMA anastomozu)" },
    { kw: ["epistaksis", "arka burun kanamasi"], target: "arteria sphenopalatina", label: "Arka burun kanamalarının ana arteri" },
    { kw: ["tehlikeli yuz ucgeni", "kavernoz sinus"], target: "vena angularis", label: "V. ophthalmica üzerinden sinus cavernosus'a bağlanır" },
    { kw: ["bypass", "greft", "lima", "safen"], target: "vena saphena magna", label: "Koroner bypass grefti: v. saphena magna & a. thoracica interna" },
    { kw: ["kan alma", "enjektor", "fossa cubitalis ven"], target: "vena mediana cubiti", label: "Önkol fleksiyon kıvrımında en sık kan alınan ven" },
    { kw: ["ulser kanamasi", "duodenum arka"], target: "arteria gastroduodenalis", label: "Bulbus duodeni arka duvarında masif ülser kanaması!" },
    { kw: ["hiatus aorticus", "t12"], target: "aorta thoracica", label: "T12 Hiatus aorticus: Aorta + Ductus thoracicus + V. azygos" },
    { kw: ["t8", "foramen venae cavae"], target: "vena cava inferior", label: "T8 Foramen venae cavae: VCI + Sağ n. phrenicus" },
    { kw: ["ureter caprazi", "su koprunun altindan"], target: "arteria uterina", label: "A. uterina üreterin üzerinden geçer" }
  ];

  const NODE_MAP = new Map();
  const ALIAS_MAP = new Map();
  const CHILDREN_MAP = new Map();

  for (const raw of RAW_NODES) {
    const id = normKey(raw.id);
    const node = {
      id,
      label: raw.id,
      sys: raw.sys || "arter",
      reg: raw.reg || "Diğer",
      up: (raw.up || []).map(normKey),
      root: !!raw.root,
      aliases: (raw.aliases || []).map(normKey),
      anast: (raw.anast || []).map(normKey),
      comp: raw.comp || "",
      no: raw.no || ""
    };
    NODE_MAP.set(id, node);
    ALIAS_MAP.set(id, id);
    const ss = stripSides(id);
    if (ss && !ALIAS_MAP.has(ss)) ALIAS_MAP.set(ss, id);
    for (const al of node.aliases) {
      ALIAS_MAP.set(al, id);
      const als = stripSides(al);
      if (als && !ALIAS_MAP.has(als)) ALIAS_MAP.set(als, id);
    }
    if (!CHILDREN_MAP.has(id)) CHILDREN_MAP.set(id, []);
  }

  for (const node of NODE_MAP.values()) {
    for (const pid of node.up) {
      if (!CHILDREN_MAP.has(pid)) CHILDREN_MAP.set(pid, []);
      if (!CHILDREN_MAP.get(pid).includes(node.id)) {
        CHILDREN_MAP.get(pid).push(node.id);
      }
    }
  }

  function resolveNodeId(query) {
    const k = normKey(query);
    if (!k || k.length < 3) return null;
    if (ALIAS_MAP.has(k)) return ALIAS_MAP.get(k);

    const noSide = stripSides(k);
    if (noSide && ALIAS_MAP.has(noSide)) return ALIAS_MAP.get(noSide);

    // Try splitting compound phrases ("arteria et vena ...")
    const cleanLead = k.replace(/^arteria et vena\b/, "arteria").replace(/^arteriae et venae\b/, "arteriae");
    if (ALIAS_MAP.has(cleanLead)) return ALIAS_MAP.get(cleanLead);

    // Plural -> singular heuristics
    const sing = noSide
      .replace(/\barteriae\b/g, "arteria")
      .replace(/\bvenae\b/g, "vena")
      .replace(/\brami\b/g, "ramus");
    if (ALIAS_MAP.has(sing)) return ALIAS_MAP.get(sing);

    // Clinical triggers match
    if (k.length >= 4) {
      for (const trig of CLINICAL_TRIGGERS) {
        if (trig.kw.some(w => k.includes(w) || w.includes(k))) {
          return normKey(trig.target);
        }
      }
    }

    // Partial fuzzy scoring (prefer exact prefix or full-word match)
    let bestId = null;
    let bestScore = 0;
    const tokens = noSide.split(" ").filter(t => t.length >= 2);
    if (!tokens.length) return null;
    for (const [alias, id] of ALIAS_MAP.entries()) {
      if (!alias) continue;
      if (alias.startsWith(noSide) && noSide.length >= 5) {
        const sc = 500 - alias.length;
        if (sc > bestScore) { bestScore = sc; bestId = id; }
      } else if (tokens.length >= 2 && tokens.every(t => alias.includes(t))) {
        const sc = 300 - alias.length;
        if (sc > bestScore) { bestScore = sc; bestId = id; }
      }
    }
    return bestId;
  }

  // BFS shortest primary chain from nodeId to a root (aorta ascendens, VCS, VCI, atrium, etc.)
  function traceToRoot(nodeIdOrQuery) {
    const startId = NODE_MAP.has(nodeIdOrQuery) ? nodeIdOrQuery : resolveNodeId(nodeIdOrQuery);
    if (!startId || !NODE_MAP.has(startId)) return null;

    const visited = new Set([startId]);
    const queue = [[startId]];
    let primaryChain = [startId];
    let altParents = [];

    const startNode = NODE_MAP.get(startId);
    if (startNode.up.length > 1) {
      altParents = startNode.up.slice(1).map(pid => NODE_MAP.get(pid)).filter(Boolean);
    }

    while (queue.length) {
      const path = queue.shift();
      const cur = path[path.length - 1];
      const curNode = NODE_MAP.get(cur);
      if (!curNode || !curNode.up.length) {
        primaryChain = path;
        break;
      }
      // Prefer aorta ascendens for arteries or VCS/VCI for veins if multiple paths exist
      const ups = curNode.up.slice();
      for (const pid of ups) {
        if (visited.has(pid)) continue;
        visited.add(pid);
        const nextPath = path.concat([pid]);
        const pNode = NODE_MAP.get(pid);
        if (pNode && (pNode.id === "aorta ascendens" || pNode.id === "vena cava superior" || pNode.id === "vena cava inferior" || pNode.id === "truncus pulmonalis")) {
          // Continue to chamber/root if desired, or treat terminal great vessel chain cleanly
          if (!pNode.up.length) {
            primaryChain = nextPath;
            queue.length = 0;
            break;
          }
        }
        queue.push(nextPath);
      }
      if (path.length > primaryChain.length) primaryChain = path;
    }

    // Remove final chamber only if we want chain to end at aorta ascendens / VCS / VCI when starting downstream,
    // OR keep chamber only when the node itself is right next to the chamber. Let's inspect:
    // User asked: arteries end at aorta ascendens; veins end at vena cava superior / vena cava inferior!
    const trimmed = trimTerminalChamber(primaryChain, startId);
    const children = (CHILDREN_MAP.get(startId) || []).map(cid => NODE_MAP.get(cid)).filter(Boolean);
    const anastNodes = getAnastomosesForNode(startId);
    const landmark = findLandmark(startId);

    return {
      node: startNode,
      toRoot: trimmed.map(id => NODE_MAP.get(id)).filter(Boolean),       // [target, ..., aorta ascendens / VCS / VCI]
      fromRoot: trimmed.slice().reverse().map(id => NODE_MAP.get(id)).filter(Boolean),
      altParents,
      children,
      anastomoses: anastNodes,
      landmark
    };
  }

  function trimTerminalChamber(chain, startId) {
    if (chain.length <= 1) return chain;
    const last = chain[chain.length - 1];
    const prev = chain[chain.length - 2];
    if (startId !== "ventriculus sinister" && last === "ventriculus sinister" && prev === "aorta ascendens") {
      return chain.slice(0, -1);
    }
    if (startId !== "atrium dextrum" && last === "atrium dextrum" && (prev === "vena cava superior" || prev === "vena cava inferior")) {
      return chain.slice(0, -1);
    }
    return chain;
  }

  function getAnastomosesForNode(nodeId) {
    const id = normKey(nodeId);
    return ANASTOMOSES.filter(a => a.nodes.includes(id));
  }

  function findLandmark(query) {
    const k = normKey(query);
    if (!k) return null;
    for (const lm of LANDMARKS) {
      if (k.includes(lm.key) || lm.key.includes(k)) return lm;
    }
    return null;
  }

  function buildCardIndex(cards) {
    const byNode = new Map();
    for (const c of cards || []) {
      const la = c.la || "";
      const candidates = new Set();
      const nid = resolveNodeIdExactOnly(la);
      if (nid) candidates.add(nid);

      // Handle compound names ("arteria et vena epigastrica inferior", "A et B")
      const low = normKey(la);
      if (low.includes(" et ") || low.includes(" cum ")) {
        const cleaned = low.replace(/^arteria et vena\s+/, "").replace(/^arteriae et venae\s+/, "");
        if (cleaned !== low) {
          const nA = resolveNodeIdExactOnly("arteria " + cleaned);
          const nV = resolveNodeIdExactOnly("vena " + cleaned);
          if (nA) candidates.add(nA);
          if (nV) candidates.add(nV);
        }
        const parts = low.split(/\s+(?:et|cum)\s+/).map(x => x.trim()).filter(Boolean);
        for (const p of parts) {
          const np = resolveNodeIdExactOnly(p);
          if (np) candidates.add(np);
        }
      }

      for (const hitId of candidates) {
        if (!byNode.has(hitId)) byNode.set(hitId, []);
        byNode.get(hitId).push(c);
      }
    }
    return byNode;
  }

  function resolveNodeIdExactOnly(label) {
    const k = normKey(label);
    if (!k) return null;
    if (ALIAS_MAP.has(k)) return ALIAS_MAP.get(k);
    const ns = stripSides(k);
    if (ns && ALIAS_MAP.has(ns)) return ALIAS_MAP.get(ns);
    const sing = ns.replace(/\barteriae\b/g, "arteria").replace(/\bvenae\b/g, "vena").replace(/\brami\b/g, "ramus");
    if (ALIAS_MAP.has(sing)) return ALIAS_MAP.get(sing);
    return null;
  }

  function findClinicalTriggers(query) {
    const k = normKey(query);
    if (!k || k.length < 3) return [];
    const out = [];
    for (const trig of CLINICAL_TRIGGERS) {
      if (trig.kw.some(w => w.includes(k) || k.includes(w))) {
        const nid = normKey(trig.target);
        if (NODE_MAP.has(nid)) {
          out.push({ target: nid, label: trig.label, node: NODE_MAP.get(nid) });
        }
      }
    }
    return out;
  }

  // Builds mobile word-block puzzle pieces for a Latin term
  const ANAT_WORD_BANK = [
    "arteria", "arteriae", "vena", "venae", "nervus", "musculus", "ramus", "ligamentum",
    "dextra", "sinistra", "dexter", "sinister", "superior", "inferior", "anterior", "posterior",
    "superficialis", "profundus", "profunda", "media", "medialis", "lateralis", "interna", "externa",
    "communis", "propria", "ascendens", "descendens", "magna", "parva", "major", "minor",
    "brachialis", "radialis", "ulnaris", "femoralis", "poplitea", "tibialis", "fibularis",
    "coronaria", "carotis", "subclavia", "axillaris", "iliaca", "mesenterica", "hepatica", "splenica"
  ];

  function buildWordBlocks(targetLa, distractorCount = 3) {
    const clean = String(targetLa || "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
    const answerWords = clean.split(" ").filter(Boolean);
    const lowSet = new Set(answerWords.map(w => w.toLowerCase()));
    const extras = [];
    const pool = ANAT_WORD_BANK.filter(w => !lowSet.has(w));
    while (extras.length < distractorCount && pool.length) {
      const idx = Math.floor(Math.random() * pool.length);
      extras.push(pool.splice(idx, 1)[0]);
    }
    const all = answerWords.map((w, i) => ({ word: w, origIdx: i, isAnswer: true }))
      .concat(extras.map((w, i) => ({ word: w, origIdx: 100 + i, isAnswer: false })));
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    return { answerWords, choices: all };
  }

  window.ANAT_VASCULAR = {
    NODES: RAW_NODES,
    NODE_MAP,
    CHILDREN_MAP,
    ANASTOMOSES,
    LANDMARKS,
    CLINICAL_TRIGGERS,
    normKey,
    stripSides,
    resolveNodeId,
    resolveNodeIdExactOnly,
    traceToRoot,
    getAnastomosesForNode,
    findLandmark,
    buildCardIndex,
    findClinicalTriggers,
    buildWordBlocks
  };
})();

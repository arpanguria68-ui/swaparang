// SPDX-License-Identifier: AGPL-3.0-only
/**
 * Words of Indian names, in Latin and Devanagari letters. Taken from the names of the invented people in
 * "Nemotron-Personas-India" (NVIDIA Corporation, https://huggingface.co/datasets/nvidia/Nemotron-Personas-India),
 * licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); changed: single words that name at least
 * 3 of some 100,000 people, without those that are ordinary words in the same texts. Sorted into two sets: words the
 * texts use mostly for people, and words that are often something else as well (a god, a place, a star), which
 * count only beside another name word.
 */
const set = (list: string): ReadonlySet<string> => new Set(list.trim().split(" "));

export const LATIN = set(
  "aaa aadhar aadhav aadilakshmi aafreen aaher aakash aamna aan aanchal aapitha aarati aarif aarifa aarju aarogya aaru aas aasari aasha aashamani aashik " +
  "aashiya aasiya aasma aasre aasu aavula abarar abdu abdul abdulla abdur abdus abdush abeda abha abhay abhijeet abhijit abhilash abhilasha abhimany " +
  "abhimanyu abhinash abhinav abhiram abhishek abid abinash abirami abmed abraham abuja abul achal achari achchamma adak adam adarsh ade adesh adhikari " +
  "adhir adilakshmi aditya adiveppa ady aeel afak afreen afroz afsana afsar afsari afshar aftab afzal agarwal agasar aggarwal agrahari ahammed ahilya " +
  "ahir ahire ahirwar ahlya aijaz ainul aisha aishath ajab ajani ajaybhai aje ajeet ajith ajitha ajmal akalya akanksha akash akbar akbari akhil akhila " +
  "akhilesh akhlesh akhtari akil akila akka akkaatai akkamahadevi akkamma akr akram akshaj akul alagoor alaka alam alamelu alamgir albert ale alex aleya " +
  "aleyamma alice alim alimuddin alkaben alla alladi alo alok aloka alpaben alpeshbhai altaf amal amala amalendu amalorpava aman amandeep amanjot " +
  "amaratbhai amarendra amarika amarjeet amarjit ambadas ambalal ambar ambekar ambesh ambhore ambika ambilkar ambily ameen ameena ameenabi ameer ameet " +
  "ameethu amena amin amina amirul amit amita amma ammaal ammaji ammal amod amoghasiddha amol amos amrapali amresh amri amrik amrin amrit amrutbhai " +
  "amrutha amudha anamika anandarav anandi anandiben anant ananta ananya anara anari anarkali anas anasuya anavari anbu ancy ande aneeta angadi angal " +
  "angel angrej anguri aniket anil anila anilaben anilbhai anilkumar anima animesh anis anisa anisha anita anitha anjaiah anjala anjalai anjali anjamma " +
  "anjana anjanaben anjaneyulu anjani anjayya anjera anji anjila anjul anjum ankalagi ankamma ankit ankita ankur ankush anmol ann annam annamma " +
  "annapurnamma annie annu ano anoara anokhi anoop anorara ansan ansar ansari anshu anshul ant antar anthoni anthony anto anton antony anu anuj anukul " +
  "anurupa anusaya anusha anusuya anvar anwar aoe aparna apoorv appa appala appalanaidu appanna appasab apsara ara aradhana arasan arasi arat arathi " +
  "arati aravindbhai arbind arbun archana areddy areeba arfa arif arifa arjan arjina arjunbhai aroda arora arpit arsad arshad arta arti arukkani arul " +
  "arumugam arunaben arunkumar arvind arya asad asaram asarf asari aseem asees aseez asgar asgari ashalata asharfi ashfaq ashi ashif ashik ashish ashok " +
  "ashoka ashokbhai ashraf ashutosh ashwinbhai ashwini asif asim asima asit asiya aslam asma asok asraf asre asur aswathi aswathy atanu ataur atchiahmma " +
  "ater athira atram atutra augustine avadhesh avanti avasthi avatar avate avati avinash avneesh avneet aya ayaj ayar ayaz ayesha ayisha aysha ayshath " +
  "ayub ayush ayushi ayyar azad azeez azhagar azim azizul baalavva baban babar babita babli bablu babugouda baburam bacchi bacchu bachan badal badam " +
  "badan badiger badki badri badyakar bagadi bagal bagavan bagde bagdi bagevadi baghel bagi bagul bagwan bahadur bahal bai baidya baigam baijanti " +
  "bairagya bairwa bais baishya baitha baj bajanti bajpai bajrang bakr bakulbhai bala baladaniya balamma balaso balaswamy balavant balavva balayya balbir " +
  "baldevbhai balekundri balia baliram baljeet baljinder balkaar balkees ballari balmani balmiki balram balu balveer balvinder balvindra balwan bamania " +
  "bamaniya bambhaniya bambhava ban banabasi banamali bandana bandari bandi bandivaddara bandna bandoo bane bangar banita bankar banke bano banoo banshi " +
  "banti banu banwari bapon bapurao bapuso barad baraiya baral barbhuiya bardhan bare barela barfa bari baria barik bariki barisha bariya barla barman " +
  "baro barook barui barun basamma basanti basargi basavannevva basavaraj basave basayya basfor basha basir baskar baski basudev basumatari batham batti " +
  "bauri bava bavita bayi beant bebi bechu beda bee beegam beegum beena beerappa beevi beg bega begam begum behara behera bekha belal beldar belim ben " +
  "beni benni benny benu benudhar benuka beoba beoya bepari bepi bera besara besra beta betageri beti bevi bezum bha bhabhor bhadouria bhag bhagavan " +
  "bhagavat bhagirath bhagu bhagwan bhagwani bhagwati bhagyalakshmi bhagyamma bhagyashree bhagyashri bhairu bhakshar bhakt bhalala bhalavi bhalerao " +
  "bhalia bhama bhanderi bhangi bhanjatri bhanuben bhanudas bhanvari bharamappa bharani bharat bharatbhai bharath bhargav bharvad bhashkar bhaskara bhati " +
  "bhatkar bhaumik bhavar bhavasar bhavesh bhavika bhavna bhavnaben bhavsar bhawri bheel bheemabai bheemana bheemappa bheer bhere bhika bhikaji bhikhiben " +
  "bhikhu bhikhubhai bhikku bhiku bhimesen bhise bhoi bhoir bholanath bholi bhoodev bhooli bhoona bhoop bhoopendra bhoopinder bhoora bhopale bhor bhuia " +
  "bhuian bhuiya bhuja bhujang bhukya bhuneswar bhungaraj bhurabhai bhure bhuri bhuria bhuriya bhuvan bhuvaneshwari bhuvaneswari bhuye bibi bibijan " +
  "biddika bidu bidyut bijendra bijli bijoy bijuli bikhabhai bikhari bikram bilal bilas bilkis bimal bimala bimla bina binda bindhu bindu binita binod " +
  "binoy binu bipan bipin biplab bipul biradar biranje birendra biresh birsa bishan bisheshwar bishoyee bisht bishu bishvis bishwal bishwanath bishwas " +
  "biswajit bita bithika bitiya bobita bodda boddu bodhi bodi bodke bodkhe bohoman bohra boina bojja bokka bonita bonta boodihala borad bordoloi boricha " +
  "borse bos bosak boya boyini brahm brahmadev brajendra brajesh brijesh buchchamma buddh buddhadeb buddhaji buddhaprakash buddhi budhani budhi budhu " +
  "bujji bulbul bulti bundu bunu burada burde bushra byakod byanaji byanazzi cae chacko chagan chaitali chakali chaki chakma chakrabasti chakrabatti " +
  "chakradhar chalavadi chaleha chalema challa chaman chamar chameli chami chamkaur champa champaben champakbhai champat chan chanagonda chanchal " +
  "chanchala chanchalben chanda chandabi chandana chandappa chandar chandna chando chandrabhaaga chandraiah chandrakala chandrakanti chandrama " +
  "chandramani chandramathi chandramma chandramohan chandran chandrapal chandrappa chandrasekharan chandrashekhar chandravati chandravva chandrika " +
  "chandrikaben chandu chandubhai changuna channavva charanjit chari chatar chatazi chaube chaudhuri chaugala chaugale chaugule chauthi chauve chavan " +
  "chavara chavda chavla chayna chedi cheeta chekuri chen chenna chennamma cherian cheriyan chetanbhai chetna chetri chettiyar chettri chhabra " +
  "chhaganbhai chhail chhathu chhatrapal chhavi chhaya chhayaben chhoti chidananda chikkodi chilakamma chiluk chimmalgi chinagundi chinch chinchali " +
  "chinju chinnammi chinta chintada chintakindi chintala chiragbhai chiranjivi chittaranjan chitturi chobi chohan chote chotelal choti chotliya chotu " +
  "chouhan choure chovtiya chowdhury christina christopher christy chudasama chugh chukka chunara chuni chunni clara daanamma daangi dabhade dabhi " +
  "dafadar daga dagadu dagdu dahiben daimari daisy daivi daka dakshaben dalaai dalai dalal dalavayi dale dali dalui dalvi damayanti damor danalaxmi " +
  "dandpat dangar dange daniel danish dar dara darekar darji darla darshana dasari dasharath dasi dass dastgirasab dasu dat datt datta dattatray dattu " +
  "daud daulat davi david davinder dawar daya dayaben dayabhai dayal dayanand dayavanti deb debaraj debasharmi debashish debbarma debendra debjani " +
  "debshri dee deelip deen deenbandhu deepa deepak deepanjali deependra deepesh deepti deepu dees deheriya dehuri dei deka deshapande deshmane desu deu " +
  "deuri devaki devamma devanand devanti devar devaram devarav devare devasi devasia devaspita devda deven devender devendra devesh devi devidas devkar " +
  "devki devnath devuben dew dewi dhaakad dhaali dhamendra dhammapal dhana dhanagar dhanalakshmi dhanapal dhandey dhanesh dhaneshwar dhanna dhanpati " +
  "dhanya dhapa dhapoo dhara dharam dharani dharen dharm dharmapal dharmaraj dharmashila dharmi dharmisthaben dharmveer dhavan dheebar dheeraj dheerendra " +
  "dhimaan dhiren dhole dhondiba dhondu dhote dhotre dhuliben dhurve dhyan diana dias digambar digar diksha dikshit dilbag dileshwar dilipbhai dilkhush " +
  "dilshad dimple dinabandhu dinesh dineshbhai dingbar dipak dipakbhai dipali dipankar dipika dipti disoja divakar divan divya divyesh diwan dkhar " +
  "dobriya dodamani dodda doddi dolai doli dolly dolu dommeti dongare doni doo dora dorasanamma dori dorje dorjee doshi dotam drapti draupadi drema dubey " +
  "dudekula dugi dujyodhan dukhni dul dulal dulali dular dulare dulari dule duli dundappa dur duradundi durai durgaiah durgamma durgarao durge durgesh " +
  "dushyanth dvivedi dwarakabai eadha ean eapen eapoor ebrahim edt edward edwin eeswari ehan ehatoon ehsan ejaz ekka elagi elizabeth ellamma ellavva " +
  "emani enishan enkateshwarlu esa esther esto eswaramma eswari ettu etwari eumar ewmar fae fafa fagu faheem fahmida fai faisal faiyaz faizan fakira " +
  "fakirappa fam farha farhan farhana farheen farid farida farooq farsana faruk farukh farzana fatema fathima fathimath fatik fatima fatma fazal fazil " +
  "ferdausi fernadies fernandez ferran firdous firoj firoz firoza fre fuli furkan gaandla gaatam gaayakavada gadade gadadhar gaddala gadekar gadivaddar " +
  "gaffar gafur gagan gajala gajanan gajaraj gajbhiye gajera gajula gakendra galagali gameti gami gamit gan ganachari ganapati gandam gandham gandi " +
  "ganeshan gangabai gangaben gangamma gangappa gangaraju gangaram gangavva gangayya gangubai ganguli gangurde gangwar gani ganiger ganju ganpat " +
  "ganpatbhai ganta ganti garasiya gare garima gasti gat gaud gauda gaudara gaude gaudra gaundi gaura gauramma gaurang gauranga gauriben gaurirani gaus " +
  "gavande gavas gavde gavit gavli gayakwad gayan gayatri gedela gedy geeta geetaben geetarani geetha geetika george ghadge ghadi ghanashyam " +
  "ghanashyambhai ghanchi ghasi gheesi ghodke gholap ghorai ghorami ghorpade ghorui ghughe gilbert gira giraj giram girdhari gireesh giri girishbhai " +
  "girja gite gitesh gloria gobind gode godi goel gogula gohel gohil gokul golapi gole golla gollapalli gomati gomtiiben gop gopalbhai gopika gopinath " +
  "gor gorachand gorai gorakh gorala gore gori gorla gorle gos gosavi gotam gotami goval govekar govind govindbhai gowala goyal gracy greeshma gubla " +
  "guchait guddi guddo gudelli gudipati gudise gudiya gudti gufran guguloth guh gujar gul gulabben gulam gulnaz gulshan gunavanti gund gunda gunde gundi " +
  "gunja gunjikar gurappa gurav gurbaksh gurcharan gurdeep gurdev gurdiyaal gurikar gurjit gurleen gurmeet gurmej gurmel gurnaam gurpreet gurtej gurubari " +
  "gurucharan gurunath gurupad gurvinder gyan gyandev gyanendra gyaneshwar gyani gyanu gyarsi habiba habibur hadapad hadimani hadish hafiza hafizul " +
  "haider hajare hajari hajira hajong hajra hak hake hakim halakarn haldar halim halima halimgali halke halli haloi halpati hama hameed hameeda hamid " +
  "hamida hamza han hanamant hanamanta hanamappa hanamavva hanbara hanchepi haneefa hanif hanifa hanmant hanmantraya hanmayya hansa hansaben hansda " +
  "hantal hanufa hanuman hanumant haokip haq har haradhan harbans hardeep hardev harendra hareshbhai hari haribhai haribhau harichandra haridas harihar " +
  "harijan harika harilal harinarayan harinder hariom haripad hariram harish harishchandra harjeet harleen harnek haroon harpreet harshaben harshadbhai " +
  "hart harvinder hasada hasan hasda haseen hasen hashim hashmi hasib hasim hasina hasmukhbhai hasna hawladar haydar hazari hazera heera heeraaben " +
  "heerabai heeralal heeramani hela helavara helen hem hemaben hemalata hemalatha hemanti hemlata hemraj hemram hera hetalben himani himanshu himmat " +
  "hinaben hippalagi hira hiraman hirekurabar hiremath hitesh hiteshbhai hivale hor hosamani hosda hosen hoshiyar hota hriday hubballi huddaara hugar " +
  "hukam hunagunda husen hussein hymavathi ibrahim idris ikbal ikraar ilaben ilahi ilakkiya ilayat iliyas ilyas immanuel imna imran imrana imrat imtiaz " +
  "imtiyaz inayat ind indal indar inder indhu indla indra indrajit indrani indravati indu induben indumati ingate ingle ingtipi inti invaati irappa iravu " +
  "irayya irfan irfana irsaad irshad isakki ishrat ishvarbhai ishwar ishwari ismail israr israt issac itagi ivan ivnati jaba jabbar jabeda jabeen jabeena " +
  "jacob jacqueline jadav jadeja jadoun jafar jagadish jagaram jagat jagatap jagdale jagdeep jagdev jagdishbhai jagir jago jagritiben jagroop jagseer " +
  "jagtaar jahan jahanara jahangir jahid jahida jahir jaibun jaidi jaina jainama jainapur jainar jaison jaiswal jaitun jaj jakia jakir jaleel jalihal " +
  "jalla jalli jamadar jamakhandi jamal jamaluddin jamatiya jameel jameela jameer james jamila jamir jamna jamuna jan jana janabai janak janakamma janani " +
  "janardan janavva jancy jane jang janga jangam jangid jangir jangle jani jannathul janni jansi janson janu jareena jarina jarnail jasbir jaseela " +
  "jashiben jashoda jashodaben jashuben jashubhai jasim jasmeen jasmin jasoda jaspal jaspreet jasvant jasveer jaswant jaswinder jatav jatinder javed " +
  "javeer jay jayaben jayakumar jayalakshmi jayalaxmi jayamma jayan jayant jayantibhai jayantilal jayapal jayashree jayashreeben jayasree jayendra jayesh " +
  "jayeshbhai jaymala jayotsna jaypal jayprakash jayvant jean jeba jeena jeenath jeenitha jeera jeet jena jennifer jerin jessy jetha jeyaraj jhade jhala " +
  "jhalo jhari jharna jhorna jhuma jhuna jhuni jhunu jiarul jiawan jiban jibin jigneshbhai jijabai jiji jinat jinu jisha jitender jitesh jithin jiviben " +
  "jiyaul jiyoti jobin joby joel jogendra joginder johan john johnson johny johra jokhu jomon jora jorina jose joseph josephine joshanaben josna jothi " +
  "joti joydeb joydeep joynal jubeda juber jugal juhi jukti julekha juli julia julie juneja junu juvan jyothi jyoti jyotiben jyotma jyotna jyotsna kaan " +
  "kaar kaash kabbur kabutari kacharu kachi kadakol kadali kadam kadappa kadar kadeeja kadir kaduba kahar kahu kailas kailasaben kailashi kaisar kaja " +
  "kajal kaji kakatakar kakde kakhandaki kaki kakoli kal kalabai kalai kalal kalavati kaleem kaliben kalindi kalipad kallappa kallavva kallo kalo " +
  "kalpeshbhai kam kamalabai kamalaben kamalamma kamalavati kamalavva kamalesh kamali kamar kamari kamatchi kambale kambar kambara kamble kamdi " +
  "kameshbhai kameshwaramma kameswara kamini kamla kamlesh kamli kamma kamrun kamta kamuben kan kanabarakar kanai kanajibhai kanak kanaka kanakadurga " +
  "kanakam kanaklata kanani kanchan kanchana kanchanben kancharla kandar kande kandh kandi kandulna kanga kanij kanjarriya kankuben kanna kannan kanni " +
  "kannu kanojia kanr kanse kant kanta kantaben kanth kanti kantilal kanubhai kanuri kanvar kanwar kanya kanyti kapadiya kapila kapilaben kapilas kapse " +
  "kapura karade karale karamali karamjit karande karavdara kare karen kareppa kariben karigar karikatti karima karingiya karishma karm karmakar karna " +
  "karnail karnati karre karri karsanbhai karshanbhai kartar karthi karthik karu karuna karunakar karuppayi kasar kashem kashibai kashiben kashim " +
  "kashinath kashmira kashree kasi kasim kasturi katara kataria katariya katiyar katkar katre kattimani kaul kaur kausar kaushal kaushalendra kaushalya " +
  "kaushar kaushik kaushikbhai kautam kavar kavare kavita kavitha kavnar kayathri kayyum kedari kela kelasa keli kelo kempa kena kendre kennedy kent " +
  "kerba kerketta keru kesari kesarvani kesava kesavan kesha keshan keshar kesharbai keshav keshi keta ketavath ketki keval kewat keya kha khadar khade " +
  "khadeeja khadija khadse khageshwar khairnar khairunnisa khajabi khaji khalid khalifa khalik khalil khalilur khalkho khanam khandakar khandelwal " +
  "khandra khant kharat khare khasana khasim khatija khatik khatool khatrin khatu khatua khatun khatunl khem khema khemka khodabhai khodija khogen khokan " +
  "khon khot khude khuman khumukcham khursheeda khurshid khushboo khushbu kiranben kiranbhai kiranjit kiranpreet kirna kirti kishorbhai kishun kisk kisku " +
  "kittur kobita kodi koiri kokate kokilaben kokul kol kolakar kole kolekar kolhe kolla kollu kom komal komala komar komathi komma kommu kona konai konda " +
  "kondeti kondiba kondru konika konkolata kopal koppada koppula kor kora korada kore korra koshlya koshti koshy kosuri kotadiya kotaiah kotamma " +
  "koteshvaramma koteswararao kothavala kotipalli kounder kovindammal kovvuri koyal kra kranti kri kripal krishnabai krishnakant krishnakumari krishnappa " +
  "krishnarao krishnareddi krishnavati krishnaveni krishnayya kritika krumari krupa kshama kshatri kshetravasi kuber kudari kujur kukkala kul kulakani " +
  "kulanthai kulsum kulvant kulveer kulvinder kulwant kumar kumari kumavat kumbara kumbhar kumbhare kumbhkar kummari kumre kumudini kunchala kundalik " +
  "kundu kunhi kuni kunju kunti kunwar kupa kupasindhu kurashi kuresha kureshi kurh kuri kuriakose kurian kuru kurubar kuruva kurva kusam kush kushal " +
  "kushama kushum kushwah kushwaha kusma kusum kusuma kusumben kuthe kutty kuvanr kuwar laa labhuben lacchayya lachami lachman lad ladki lagamappa " +
  "lagamavva lahanu laila lajja lakda lakhan lakhani lakhi lakhveer lakkar lakra lakshar lakshikant lakshirani lakshmamma lakshman lakshmanarao " +
  "lakshmanbhai lakshmav lakshmayya lakshmi lakshmibai lakshmiben lakshmidevamma lakshmidevi lakshmidhar lakshminarayana lakshmipriya lakshon lakvinder " +
  "lala lalabhai lalabi lalata lalbabu lalchand lali lalit lalita lalitha lalta lalti laltu lalvani lamani landge lanjevar laskar latabai latif latika " +
  "latrmi lats latti lav lavanya lavkush lavte lawrence laya layak layek lazar leelaben leelavati leena lekha lekhraj lenka letchumi liaquat lichma lija " +
  "lilabai lilavati lilhare lili lily limabaji limbani lincy ling linga lingamma lingayya lipika lissy liz lla lobo lochan lodha lokendra lokesh lokhande " +
  "loknath londhe lotha lucy lugun luhar lukhi lukman lutfar lyngdoh maal maalagar maalavva maalgi maalti maanjhi maanji maatathi mabubi machar machi " +
  "macy mad madan madar madari madavi maddala madde madevi madh madhavarao madho madhoo madhu madhuben madhubhai madhukar madhure madhusita madhusoodanan " +
  "madi madiga madina madivalaappa madne madu madugula magadumma maganbhai magdoom magesh mageshwari magi magre magul mahabub mahadev mahadevappa mahajan " +
  "mahakud mahakur mahalder mahale mahalik mahammad mahanand mahanri mahant mahantesh mahanthi mahapat mahara maharani mahasari mahat mahato mahaur " +
  "mahavar mahaveer mahboob mahbub mahendrabhai maheshbhai maheshwari mahida mahima mahinder mahipal mahmad mahmood mahmud mahore maida maidin mainal " +
  "maisnam maiti majda majeda majeed majhi maji majibur majid majumdar makadiya makanadar makbul makhija maktumasab maku makvana mal mala malaika malakar " +
  "malakva malani malar malek mali malik malka malkeet malla mallamma mallappa mallavva mallayya mallesha mallik mallinath mallu malti malviya mamata " +
  "mamataben mamataj mamatha mamidi mamita mamni mana managuli manan manang manasi manasukhbhai manasuri manda mandakini mandal mandalya mandapaka " +
  "mandeep mane manekaben mangali mangamma mange mangu manguben maniben manik manikandan manikanta manikkam manilal manisha manishaben manishbhai manita " +
  "maniyar manjalata manjay manjeet manjit manjot manju manjuben manjula manjulaben manjunath manjur manjurani manjuri manjusri mankar manmath manmohan " +
  "mannem manni manohar manoja manojbhai manokaran manorama manpreet mansha mansi mansoor mansoori mansur mansuri mantala manti mantu manu manuara " +
  "manubhai manvar manzoor maqsood mar maragoor marak marandi marangmay maravi marayam mardi margaret mari maria mariam mariamma marie marik mariya " +
  "mariyam mariyamma mariyavva marjeena marjina marni maroti marri marskole martin martina maruti mary maryam marykutty masa masali masaram masih mast " +
  "mastan masum masura matha mathada mathai mathapati mathew mathews mathi mati matilda matta mattaparti matthew mattum maun maurya mausumi mavi maya " +
  "mayank mayarani mayavva mayur mazi meda medhi meena meenaben meenu meer meera meesala megar megha meghi meghnad meghwal mehar meharun mehra melinamani " +
  "memon menaka mende menka mer meraj mercy merin merry merugu mery meshram mestri methi metilda mettu mevada mewa mhaske mhatre mia michael midya " +
  "mijanur milind miltree min mina minabai minakshi minat minati minj minta mintu minu mira mirge miriyala mirji mirkam misaal mishri misiriya misriya " +
  "mistri mita mitali mithilesh mithlesh mithra mitta mittal miyan modi modok mogal moh mohamed mohammad mohammed mohanan mohanbhai mohar mohd mohini " +
  "mohit mohite mohni mohod mohont mohsin moideen moin mokashe mokashi mol molla molya momena momin momina mona monali monalisa mondal mongola moni " +
  "monika monisha monoranjan monotosh montu monu mool moorti moran mori mory mosa moses mostafa mote motiben motilal motiram moumita mounika moyna " +
  "mridula mrinal mrityunjay mubarak mubeen mubina mudavat mudi mugalkhod mugamathu mugamuthu muh muhammed mujammil mujavar mujeeb mujib mukesh " +
  "mukeshbhai mukhaji mukhiya mukhtar mukim muktaaben muktabai muktar mukti mukund mukundan mukut mul mulani mulga mulla mullai mulna multani mumtaz " +
  "mumthas mumu munde mundhe muneer munesh mungiya muni munia munir munira munish munna munni munta muppidi mur mura murakute muraleedharan murali " +
  "muralidhar muralikrishna murari murat murli murm murmu murtaza murthi murti musa musarat musarrat mushir muskaan mustafa mustak mustaq mustaqeem " +
  "mutagekara muthu muttanna muttappa muttavva muttayya muttineni mutyala mutyalu naachiyar naag naamadeva naanvi naayagam naayagi naayakkar nabayan " +
  "nabeesa nabkumar nad nadaf nadap nadaph nadara nadhaf nafis nafisa nagalakshmi nagamani nagamma nagappa nagaraja nagaraju nagaral nagaratna nagaveni " +
  "nagavva nageena nagendra nagesh nageshwar nagjibhai nagma nagpal nagur nagvanshi nagvekar nahak nahid naik naikara naim naima naiya naj najamul najeer " +
  "najim najima najir najira najiya najma najmeen najra najrana naju nakarani nakka nakkala nakshar nakul nakum nakusa nal nalavde nalini nalvaya nam " +
  "nambaru nambikkai namdev namita namrata nan nanaji nancharamma nancy nandakishor nandaniya nandanwar nanduben nanhe nanhi nannavare nanni nanubhai " +
  "naranbhai narang narasamma narasimhudu narayanamma narayanan narayanarao narayani naresh nareshbhai narjabi narjari narmadaben narsamma narsayya " +
  "narvade nasar naseem naseema nashima nasib nasima nasir naskar nasreen nasrin nath natha nathiya natvar nausad naushad navaneeth navas navdeep naveen " +
  "navin navjot navnath navneet navpreet navya nawaz nayab nayak nayanaben nayanbhai nayar nayek nayika nayka naykodi nazar nazia nazmeen ndi necha neeba " +
  "neel neela neelam neelamben neelamma neelappa neelavva neelu neera neeraj neeruben neeta neethu neetu neha nehal nelson nembaru nemi neminath nenavath " +
  "nesa nesha netramani netranand nevare nidhi nihal nihar nikam nikhil nikita nilam nilesh nileshbhai nilima nilofar nilopar nimai nimbalkar nimisha " +
  "nimmakayala nimmala ningamma ningappa ningavva niraj nirama niranjan nirjala nirod nisa nisha nishad nishamani nishant nishu nitai niteesh nitesh " +
  "nithin nitin nitinbhai nitya nityananda nivas nivritti niyati niyaz nomula noni nonigopal nookaraju noor noorjahan noorjan noyon nujahat nur nuri " +
  "nurjaha nurjahan obola obulamma odedara odeyar oinam ojha oleti omana omar omkar omprakash oram orao otaru oto ots paa paal paanu paaturi pabati " +
  "pabitra pachia pad padala padam padamavathi padekar padhan padhi padhiar padmamma padmavathamma padmavathi padmavati padvi pagadala pagare pagi " +
  "pahadiya pahan pai paik pakala pal palagiri paliwal palla pallavi palli palo palr palvinder pammi pampi panasre panchal pancham panchanan panchani " +
  "panchugopal pandappa pandaya pande pandhare pandhari pandi pandian pandiyan pandor pandu pandugol panika panja pankajbhai pankak panuganti panwa pap " +
  "papa papamma papi papia papita paradhi parag paragoda paraj parakkat param paramanand paramanik paramar parameshwar parameshwari parameswaran " +
  "parameswari paraminder parappa parasappa parashuram parateti parathi parbat pardeep pardeshi pareet parera pareshbhai pargat pargi parida parihar " +
  "parimal parimala parimita parit paritha paritosh parmajit parmanand parmar parmila parneet parshuram parte parth paru parul parulben parvatabai " +
  "parvatamma parvathi parvati parvin pasad pasha pasupuleti paswan pat patange patasi patel pathade pathan pathi pathima pathumma pati patil patle " +
  "patnavadiya patni patole patra pattaar pattanashetti patton paul pavan pavani pavara pavithra pavitra pavra pavti pawar pazhani pedda pee peerajade " +
  "pek pekam pendari pendyal pentakota pereira periya peru perumalla peter philip phool phoolan phul phula phulchan phulchand phuleshwari phulia phuliben " +
  "phuljhari phulkumari phulmani phulmati phulmoni phulo pia piar pichai pilla pillai pilli pima ping pingki pinjari pinki pinto pintu pipaliya piraji " +
  "pitabas pitam pittala pivi piyali piyari piyush pod poddar pokle polamma pompa poni ponnada ponnu ponnusami poojan poojari poojer poonam poongodi " +
  "popat por poraval pore poshamma pote pothala pothuraju potnooru potu pra prabha prabhaben prabhakaran prabhasiini prabhasini prabhat prabhati " +
  "prabhavati prabhjot prabir pradeep pradhan pradhani pradip praful pragati prahlad prajapat prajapati prakash prakashbhai pralhad pramanik pramila " +
  "pramita pramod pranati pranita praphulu prasanta prasanth prasanthi prasenjit pratama pratap pratapbhai prathp pratik pratiksha pratima praveen " +
  "praveena pravej pravesh pravinaben pravinbhai prayagbai preet preeti prema premila premlata prempal premvati prerna prince princhi prishpa priti priya " +
  "priyanki priyanshu pruntha pujeri pullamma puma punam pundalik puniben punita punitha puniya puntuchandra purkait purn purti purushothaman pushpa " +
  "pushpaben pushpalata pushpamma pushpanjali pushparaj pushpavathi pushpendra puspa putta putul pyare pyari pydamma qamar rabeya rabidis rabina rabiul " +
  "rabiya rachel rachna rada raddiya radha radhabai radhaben radhamani raees rafia rafik rafiq rafiqul ragesh raghaveer raghunandan raghuvanshi raghveer " +
  "ragul raguman rahangdale rahees rahena rahila rahim rahima rahiman rahisa rahmat rahnuma rahul rahulbhai raiben raikwar raina rais raisa rajabhau " +
  "rajabi rajak rajamma rajan rajanarayana rajani rajanna rajaram rajarao rajareddy rajashekar rajashekhar rajashri rajat rajayya rajbanshi rajbhar " +
  "rajbir raje rajeev rajendar rajender rajendra rajendran rajes rajesab rajesh rajeshbhai rajeshkumar rajeshwar rajeshwari rajeswari raji rajib rajinder " +
  "rajiv rajiya rajiyabi rajkishor rajku rajkumari rajmani rajmati rajneesh rajni rajo rajpal rajpati rajpurohit rajrani rajshri raju rajubhai rajvanshi " +
  "rajvanti rajvati rajveer rajvinder rajwar rake rakesh rakeshbhai rakhal rakhi raksh rakuni ram ramabai ramaben ramabhai ramabhau ramachandrarao " +
  "ramadaevi ramadevi ramadhan ramadurga ramakant ramakanth ramakka ramakrishan ramalakshmi ramamani raman ramana ramanagouda ramanaiah ramanamma " +
  "ramanand ramanbhai ramandeep ramanjaneyulu ramapad ramarao ramasami ramashish ramavat ramavath ramavati ramayya rambha rambu ramchandra ramdas ramdev " +
  "ramdulari ramendra rameshbhai rameshwari rami ramila ramilaben ramjatan ramji ramjibhai ramkali ramkishor ramkrishna ramla ramna ramnaresh rampravesh " +
  "ramraj ramrao ramrati ramsevak ramteke ramu ramuben ramudu ramulamma ramulu ramvati ramveer ramvilas ramya rana ranchodbhai randheer randive rane " +
  "rangnath rangraav rani ranjana ranjanben ranjata ranjay ranjit ranjita ranjitbhai ranjith ranju rano ranpariya ranu rara rasal raseed raseeda rasheed " +
  "rashi rashida rashita rashitha rashmi rashmiranjan rashmita rashrita rasida rasidi rasikbhai rasool rastogi rasul ratanben ratheesh rathinam rathnamma " +
  "rathod rathodiya rathva rati ratilal ratna ratnakar ratnakumari ratnav ratnesh ratni rato ratti raushan rav rava ravanamma ravani raveena raveendra " +
  "ravendra ravia ravikant ravikumar ravina ravindar ravindu ravishankar ravita ravjibhai ravneet ravte ravu rayappa rayudu razaq razia raziya razzak " +
  "reba rebati rebecca rebika redi reema reena reeta regina rehana rehanaben rekha remani remya renju renu renuka renukaben resham reshma reshmaben " +
  "reshmi revaben revati rezina rezoul richard rihana rijia rimpa rina rinchin rinki ripan rishidev riswana rita ritaanjali ritesh rithe ritika riv riya " +
  "riyang riyasat riyaz rizwan rizwana rizya rla robert robina robinson rohidas rohini rohitash rohni roja rojina rokia roli romar romesh ron rongpi " +
  "ronjit roop roopa rosamma roshan roshna roshni rosie roslin roto rubia rubina ruby ruchi ruchika rudrappa rugi ruhi ruides rukhma rukhmabai rukhsana " +
  "rukhsar rukhshana rukkavva rukma rukmani ruksana ruksar rukshana rukuni rul ruma rumana rumki runa runu rup rupa rupali rupan rupendra rupesh rustam " +
  "ruvi saab saadiya saalunke saami saav saavak saavanta saayamma saayan saayilu saayira saba sabana sabera sabia sabihah sabila sabina sabir sabira " +
  "sabita sabitha sabitri sabkar sabra sabu sachdeva sacheen sada sadam sadanand sadashiv sadashiva saday saddam sadees sadek sadhan sadhata sadhu " +
  "sadhukha sadik sadre saeed safia safina safiq safiya saghir sagolsem sagunthala sah saha sahabuddin sahadev sahani sahay sahaya saheb saheba sahera " +
  "sahid sahida sahil sahina sahnaj sahni sahodari sahota sahu saida saidamma saidulu saifi saiful saikat sailaja sailo saima sain saini saira sairun " +
  "saiyad saiyath sajahan sajal sajan sajda sajeda sajeev saji sajia sajid sajida sajitha sajjan sajni sakaraben sakaya sake sakendra saket sakhare " +
  "sakhubai sakila sakina sakir sakira sakkubai sakthivel saku sakul sakundala sakuntala sakya saladi salam salauddin saleem saleema saleena saleha sali " +
  "salim salima salkhe salma salomi salui salunke salunkhe salve samad samadar samadhan samanta samar samarth sambath sambhaji sameem sameema sameena " +
  "sameer sameera samima samina saminathan samir samiran samita sampa sampati samrajyam samrin samshad samshar samsul samuel san sana sanadi sanantara " +
  "sanat sanatan sanchita sandeep sandhya sandhyarani saneeta sanehi sangada sangappa sangavva sangeeta sangeetaben sanghvi sangita sangma sani sanjana " +
  "sanjat sanjaya sanjaybhai sanjeev sanjib sanjida sanjit sanjita sanjiv sanjoo sanju sankar sankararao sankhla sanmuk sanni sanodia sanoj santa santana " +
  "santara santha santhakumari santhi santhosh santi santokben santokh santosh santoshi santu sanyasamma sanyukta sar sara sarabjeet sarada saradha " +
  "sarafat saraj saral sarala saramma sarangadhar saranya sarasvati saraswathi sarath saravanan sarda sardar sareen sareyam sarfaraz sarif sarifa sarika " +
  "sarinder sarita sarkar sarlaben sarmila sarode saroj saroja sarojaben sarojini sarojni sartaj saru sarup sarvaiya sarvar sarvesh saryam sasi " +
  "sasidharan sasikala saspita satam satapathi satappa satbir sateesh satendra satheesh sathi sathis sathish sathvara sathya sathyam sathyanarayan sati " +
  "satish satishbhai satnam satpal satpute sattamma sattar sattayya sattemma sattevva satveer satya satyamma satyan satyanendra satyapal satyavan " +
  "satyavati satyaveni satyendra sau saubhik saudagar saudamini savant savina savinder savita savithri savitramma savitri savliya saxena sayam sayar " +
  "sayyad scaria sebastian sebati seeg seema seena seeng seenivasan seetha sek sekh selima selin selina sella sellemmaal selva selvam selvi sena sengar " +
  "seni senma senpaga senthamizh senthil senthoor sentu serina seth sevak seviyar seyyathu sezhiyan sha shaam shaba shabar shabbir shabeer shabhana " +
  "shabina shabnam shadma shafik shagufta shaha shahabuddin shahadev shahana shahanaz shahare shahida shahina shahista shahjahan shahnawaz shahnaz " +
  "shahzad shahzadi shaik shaikh shailaja shailbala shailen shailendra shailesh shaileshbhai shaili shailja shaina shair shaista shaitan shajadi shajda " +
  "shaji shajitha shakil shakila shakina shakira shakul shakuntalaben shakya shalini shalu sham shama shamar shambhunath shameema shameena shami shamim " +
  "shamima shamla shamma shampa shamsad shamshad shamshere shan shana shanabhai shankarayya shankarbhai shankareppa shankari shankarsan shankramma " +
  "shankrappa shanmukha shant shanta shantabai shantaben shantamma shantana shantappa shantilata shantu sharad sharada sharadaben sharadbai sharannappa " +
  "sharat sharifa sharmi sharon shatrudhan shatrughan shaukat shaukeen shayra sheba shedge sheeba sheeja sheelam sheema sheena sheesh sheetal shefali " +
  "sheik sheikh shek shekar shekh shelar shelke shende shendge shereefa sherin shesh sheshrao shete shetti shibani shibin shiddappa shifa shiju shikandar " +
  "shikdar shikha shila shilpi shimpi shingane shingare shintri shireen shirisha shirodkar shirsat shish shishir shital shitole shivagouda shivalingappa " +
  "shivam shivamma shivananda shivanarayan shivanath shivappa shivashankara shivdas shivendra shivji shivkumari shivleela shivram shiyal shobhabai " +
  "shobhan shormi shoshila shovarani shrabanti shravan shreemant shreenivas shreepat shreepati shrihari shrikant shrimali shriman shrimanth shrimati " +
  "shrinu shripati shrirang shrivas shrivastav shubangi shubendu shubh shubhadra shubhalakui shubham shubhankar shuddhodhan shudra shukra shushil " +
  "shushila shvar shyama shyamali shyamapad shyamvati shyamveer sia siddamma siddappa siddharth siddheshwar siddhika siddhiki siddiki sidram sih sikdar " +
  "siluvai simaben simar simde simhadri simon simran sindagi sinde sinder sindr singhal singla sinna sipai siraj sirisha sisodia sitara sivakami sivan " +
  "sivarama siyamala smeh smitha sneha sobhana sodan sodha sofia sogra sohail sohan soj solai solanki solki som soma somabari somabhai soman somanath " +
  "somani somen somendra somesh somiben somresh sonabai sonaben sonalben sonam sonar sonavane sonawane sone soni sonia sonkar sonone sonune sopan " +
  "soujanya sravani sreedhar sreejith sreekanth sreenivasulu srinivas srinivasarao srinivasu srinivasulu srinu sruthi sruthy stephan stree suba subal " +
  "subarna subash subasini subedar subha subhadra subhan subhas subhash subhashini subhavati subhendu subir sublakshmi subramani subrao subrat suchila " +
  "suchita sud sudam sudama sudarsan sudesh sudhaben sudhakar sudheer sufal sugala sugan sugandha sugia sugna sugrata sugreev suguna sugunamma suhara " +
  "suhasini suhra suja sujan sujata sujay sujit sujith sukadev sukant sukanta sukanti sukanya sukesh sukh sukhdeep sukhdev sukhi sukhia sukhjinder " +
  "sukhlal sukhvati suki sulekha suleman sulochna sultana sumaiya sumalata sumalatha suman sumanbai sumanben sumanta sumathi sumati sumer sumi sumit " +
  "sumita sumitra sumitraben sumitri sumiya sumon suna sunagar sunaina sundarabai sundaram sundaramma sundari sundi sunilbhai sunita sunitha suniti " +
  "sunkara suparna supraja supriya surajben surajit surajmuni surana surath suren surendra surendran suresh sureshbhai suria surji surnd survase surve " +
  "suryakumari suryanarain suryavamshi suryavanshi susamma susan suseela sushama sushant sushil sushila sushilaben sushma sutar sutnga sutradhar svami " +
  "swain swapna swapni swapri swarna swarnakar swarup swathi swati sweta swetha syara syed syeda taak taayavva tabarak tabassum tabasum tabrej tad tadvi " +
  "tahera tahir tahira taide tajmira takle talamay talari talavara taleb talib talikoti talluri talpada talukdar tamang tamboli tamila tammanna tanaji " +
  "tanbe tandel tandri tania tanmay tanti tanuj tanushri tanvar tanveer tanya tapan tapas tapasi tapeshwar taple tarabai taraben tarafdar tarak taral " +
  "taranum tarapad tararani tarsem tarulata tarun tasleem tasneem tasveer tat taufik tauhid tausif taylor tayyab teenaben teggi tejalben teju tek tekam " +
  "teli terang tessy tetri tha thakkar thakor thakre thampi thaneswar thankachan thankappan tharakan thasneem thasni thavamani theng theradal thevar " +
  "thilip thirumalai thirupathamma thirupathi thodakar thombare thorat thota thu thula thulasi tichapi tigga tikam tilak tina tippanna tippavva tirki " +
  "tirth tirupathamma tiwadi tofan tom tongbram tony toppo totada trahikar trashi trilochan trilok trinath tripti tryambak tta ttula tudu tulasa " +
  "tulasamma tulasi tumpa tuna tuniki tupe turi turu tusharbhai tyagi ubashee uda uday udaya udayar udayveer uddhav udeen udke ugle uike ujagar ujjwal " +
  "ujma ukabhai uke ukkali ulla uma umadevi umakant umar umarani umarav umedbhai umesh umeshankar umeshbhai umila umirla umme ummu ummul umre unni " +
  "unnikrishnan upadhyay upasana upen uppala uppara uraav urain urao urmeela urmila urmitra urov urpa usen usha ushaben usharani ushen usman utar utpal " +
  "vaa vaaland vaali vaalikar vaanan vachan vachani vadapalli vadar vaddar vadde vaddi vadhela vadhri vadivu vadla vagh vaghari vaghasiya vaghmare " +
  "vaghmore vahora vai vaibhav vaid vaidya vaijanti vais vakil vakila vakode vala vali valiben valikar vallepu valmiki valvi vaman vanamala vandana vanga " +
  "vani vania vanita vanitha vankar vankhade vankhede vano vanshi vantala vanti var varalakshmi vardoo varghese varia varinder varnwal varsha varshaben " +
  "varshney varughese varun vasan vasanben vasanik vasantben vasanth vasantha vasanthi vasanti vasava vasave vaso vasudev vat vati vatsala vatsalabai " +
  "vavita vay ved vee veedu veen veer veera veeraiah veeramma veeravalli veerayya veeri vegam vekriya vel vellai velpula velu vembu vemma vemula venkaiah " +
  "venkamma venkanna venkappa venkata venkataamma venkatalakshmi venkatamma venkataramana venkatarao venkatareddi venkatayy venkateshwararao " +
  "venkateshwarlu venkateswarlu venkatrao venkayamma vetri vibhuti victor vidha vidhya vidyavati vignesh vijailaxmi vijaya vijayaben vijayalakshmi " +
  "vijaybhai vijendra vikas vikram vikrant vilas vimal vimala vimatr vimlabai vimlara vimlesh vina vinay vinaya vinayak vincent vind vindra vineet vinesh " +
  "vinita vinod vinodbhai vinoth vinubhai vipin vipul vipulbhai virendra viresh viruben visalakshi vishakha vishal vishalkumar vishnoi vishnubhai vishram " +
  "vishwakarma vithalbhai vitthal vitthoba vivek vivi vizhi vrajesh vrinda vrushali vyankat vyapari waheed wahid wahida wajid wasim wati weelam wel wibha " +
  "widhi wijeta wilson yaa yadagiri yadamma yaduvanshi yakub yalla yallamma yallappa yallavva yam yamanappa yamanavva yameen yamunabai yan yarlagadda " +
  "yasar yaseen yashoda yashodabai yashvant yashwant yasmeen yasmin yella yena yesu yevle yogendra yogesh yogeshwar yogita yudhishir yugal yugandhar " +
  "yumnam yunus yuthika yuvraj zabed zaharlal zahir zahra zamman zareen zeliang zubaida zubeda zubeida zuber "
);
export const LATIN_WEAK = set(
  "aamir abbas abida abu acharya adi adil aditi ahmad ahmed ahsan aishwarya ajay akhtar akshay ali alia alka allu amar amaravati amarnath amir amitabh " +
  "amjad amman amrish amrita amti ananda angami anish anjan anju anm annapurna anubhav anuja anup anupam anupama anuradha anurag apparao aravind ari " +
  "arjun armaan arpana arpita aru arun aruna arup asha ashwin atul ayodhya ayyappa azam aziz babasaheb babu babul babulal baburao badami bade bag bagchi " +
  "bagh bahu bahubali baiga bairagi baisakhi bajirao bajpayee bal balaji balak balakrishna balakrishnan balappa balaram balasaheb baldev bali bandhu " +
  "bandopadhyay banjara bansal banshidhar bansi bansode bapi bappa bapu barfi barot barsha barua basant bashir basu batra bawri bela bests bhadra bhadri " +
  "bhagirathi bhagwat bhagya bhai bhaiya bhalla bhan bhandari bhanu bhanumati bhanushali bhanwar bharathan bharathi bharati bharatiya bhardwaj bhaskar " +
  "bhatia bhatt bhattacharya bhau bhavan bhavani bheem bheemanna bhil bhim bhima bhimrao bhimsen bhola bhosale bhosle bhumia bhumika bhupendra bhushan " +
  "bhutia bibhuti bihari bijay biju bikash bin birbal bishwajit biswal biswas bora borkar bose braj brij burra chaitanya chakraborty chand chandan " +
  "chander chandni chandra chandrabhan chandrakant chandravanshi channappa charan charles charu chattopadhyay chaturvedi chaudhary chauhan chaurasia " +
  "chetan china chinna chinnappa chitra chopra choudhury dada dadhich dahiya daku dalbir damodar darshan darshini das dasara dasgupta dave davis " +
  "debabrata deepika des desai desh deshmukh deshpande dev deva devan devara devaraj devdas dey dhan dhananjay dhania dhanraj dhanu dharmendra dharmesh " +
  "dholi dhruv dil dileep dilip dinkar dodiya doma dongre durga durgavati dutta dwarka ekta fakir fateh fernandes florence francis gabriel gaddam gadi " +
  "gajendra gajjar gali gandhi ganesh ganga gangadhar garg gari gaur gaurav gauri gawai gazi geetanjali ghatak ghosh ghoshal ginni giridhar girija girish " +
  "gitanjali gomti gond gopal gopala gopalakrishna gopalakrishnan gopi gorakhnath goswami goud govinda gowda grace guddu gulab gulabi gulzar gupt gupta " +
  "gurjar gurram gurung gutti habib hafiz haji handa hande hans harbhajan hardik harikrishna hariprasad harjinder harshad haseena hawa hazrat heena hegde " +
  "hema hemant hina hiralal holi hosur husain hussain ila imam inamdar indira iqbal isaac islam israel jaan jadhav jadu jagan jagannath jagdish jageshwar " +
  "jagruti jaha jai jain jal jalal jami janaki janardhan janki jasleen jat jawahar jaya jayanta jayanthi jayanti jayaram jee jeevan jesus jha jignesh " +
  "jiten jitendra jitu jogi joshi jyotish kabhi kadu kailash kajol kaka kala kalam kalavathi kale kali kalia kalidas kalipada kalita kalla kallu kalpana " +
  "kalpesh kalu kalyan kalyani kamal kamala kamat kameshwar kanhaiya kani kanu kapil kapoor kar karam karan kari karim karthigai karthika kartik kashi " +
  "kashyap katta katti kavali kaveri kavya kay kazi kedar kesar keshri khader khaja khan khandare khandekar khandu khanna kharadi kharwar khatoon khatri " +
  "kiran kisan kishan kishor kishore kokila kola koli kolli konkani koteswara kotha kothari koya krishan krishnamurti krishnan kriti kui kuldeep kulkarni " +
  "kumaran kumhar kunj kuntala kurmi kurup kutti laad lakhbir lakshmikant lal lalan lallu lalu lama lan lanka lata latha laxmi leela lepcha lijo lodhi " +
  "lohar lucky maa maan madhan madhav madhavan madhavi madhumita madhur madhuri madhusudan maha mahadevi mahalakshmi mahalaxmi mahananda mahanti " +
  "mahapatra mahar maharaj maharana mahavir mahender mahendra mahesh maheshwar mahto maitri makhan malathi malika malini malkhan mallika mallikarjun " +
  "mallikarjuna mamta manas manasa mandala mang manga mangal mangala mangesh mangi mangla mangli mani manish manjari manna manoj marang marina maru " +
  "maryada meenakshi mehboob meher mehta mekala menon meri milan mir mirabai miraj mirza mishra mithun mitra miya mochi mohan mor moti muduli muhammad " +
  "mukherjee mukta mula munawwar munda munshi murlidhar murthy murugan naan nabi nadeem nag naga nageswara nai naidu nair nalla nana nand nanda nandalal " +
  "nandan nandi nandini nandita nar narasimha narayan narayana narendra nargis narinder narsing nathu nawab nayaka nayan nazir nazrul neena neeru negi " +
  "nigam nirmal nirmala nisar nita nithya nitu nivedita nizam node nusrat osman padma palle pana panda pandav pandey pandit pandurang pandya pani " +
  "panicker pankaj pant pappu parab paras parashar parasnath parbati parekh paresh pari parikh paro parveen parvez patankar pathak patidar patnaik patti " +
  "patwari pawan pay payal pema perumal pinjara pol pooja prabhakar prabhas prabhu prafulla pranab prasad prasanna prashant prateek pratibha pravin " +
  "prayag prem pritam priyadarshini priyanka pujari puneet purna purnachandra purnima purushottam pyar rabari rabi rabindra rabindranath rabri " +
  "radhakrishna radhakrishnan radharani radheshyam radhika rafi raghav raghavan raghavendra raghu raghubir raghunath rahman rai raj raja rajkumar rajput " +
  "raksha rama ramachandra ramachandran ramaiah ramakrishna ramani ramappa ramayan ramesh rameshwar ramkumar ramlal ramnath ramprasad ramzan ran ranbir " +
  "ranga rangamma ranjan ranjani ranveer rao rashid rasiklal ratan rath rathi rathore ratnam raut raval raveendran ravi ravinder ravindra ravji rawat ray " +
  "raza reddy revathi richa rinku rishabh rishi ritu riyas robin rohan rohit roman rose roy rudra rukh rukmini ruth sable sachin sadhana sadiq safi " +
  "sahana sahar sahi sai saif saina sakharam sakhi sakshi salman sam sama sami samrat samson sangam sangeetha sangram sania sanjay sapna saraswat " +
  "saraswati sarat sarla sat sathe satyajit satyam satyanarayan satyanarayana satyavathi saumya saurabh saurav savitha sekhar selvan sen shabana shabir " +
  "shadab shafi shah shahbaz shahul shaila shakir shakti shakuntala shambhu shani shankar shankarlal shanmugam shantanu shantaram shanti sharan sharda " +
  "sharif sharma sharmila shashank shashi shashikala shashikant sheela shekhar sher sheth shetty shibu shikhar shil shilpa shinde shipra shiv shiva " +
  "shivaji shivakumar shivangi shivani shivkumar shivlal shivnath shivprasad shivraj shivshankar shobha shobhana shraddha shree shri shridhar shrinath " +
  "shrinivas shruti shubha shukla shweta shyam shyamal shyamlal sikandar simhachalam sindhu sing singha sinha sita sitaram siva sivakumar smita sohni " +
  "somnath sona sonal sonali sonu soren sree sreedevi sridevi srikanta srikanth srinivasa stella stephen sua subodh subramanian subramanyam suchitra " +
  "sudarshan sudeep sudha sudhanshu sudharani sudhir sufia sujatha sukhwinder sukumar sulochana sultan suma sunanda sundar sunil sunny sur surabhi " +
  "suraiya suraj surayya surekha surender suri surjit surya suryakant suryanarayana susheela sushmita suthar swami swapnil swaroop syam tai taj tara " +
  "taslima tata tati teerath tej thakar thakur thapa thi thik thomas tirupati tiwari tomar tripathi trivedi triveni tsering tukaram tula tulsi uddin udit " +
  "upendra uppu urvashi uttam vaishnav vaishya valli valluri varma vasant vasu vasudevan veena venkatesan venkatesh venkateshwara venkateswara verma " +
  "victoria vidya vijay vijayan vineeth vishnu vishwanath vishwas vivekananda vyas wali waris wat wazir william xavier yadav yamuna yash yashpal yogi " +
  "yusuf zainab zakir "
);

export const DEVANAGARI = set(
  "अंकिता अंगडी अंगूरी अंग्रेज अंजना अंजनि अंजनेयुलु अंजम्मा अंजलि अंजु अंजुम अंथोनि अंबिका अंबीलकर अंसर अकबर अकिला अक्कम्मा अक्का अक्र अक्रम अखिल अखिलेश " +
  "अख्तारी अगारवाल अगासर अजयभाई अजीज अजीम अजे अडक अडेम अथिरा अदिल अनबु अनवर अनसूया अनामिका अनावरी अनिता अनिथा अनिमा अनिल अनिला अनिलाबेन अनिस अनीशा अनीसा " +
  "अनु अनुरूपा अनौखी अन्ट अन्तोनी अन्नंदी अन्ना अन्नाम्मा अन्नु अन्सारी अपरना अप्पाराओ अप्पासाब अफजल अफताब अफरीन अफरोज अफसाना अबुल अब्दुर अब्दुल अब्राहम " +
  "अभय अभा अभिजीत अभिषेक अमंदीप अमन अमनजोत अमरजीत अमरावति अमरीक अमरीन अमरेश अमल अमालोरपवा अमित अमिता अमीट अमीथु अमीन अमीना अम्मा अम्मान अम्माल अयूब अरती " +
  "अरमान अरिफ अरुणा अरुणाबेन अरुमुगम अरूप अरेड्डी अरोडा अर्जुन अर्शाद अलोक अलोका अल्पणा अल्पाबेन अल्पेशभाई अल्ला अल्लाडी अवतार अवधेश अविनाश अशरफ अशिष " +
  "अशुतोष अशोक अशोकभाई अशोका अश्विनभाई अश्विनी असगर असरफ असराफ असारी असिफ असिमा असिया असुर असोक अस्मा अस्लाम अहमेद आंभोरे आजगर आजाद आजित आदित्य आनूप " +
  "आन्शू आबिद आमाना आमीर आमोल आयिशा आयेशा आयेसा आरफा आरिफ आरु आरुल आरूण आरोग्य आर्टा आर्या आलम आलमगीर आल्बर्ट आवूला आशर्फी आशामनी आशिफ आशिया आसीम आहिर " +
  "आहिरवार आहिल्या आहेर इंटी इंदिरा इंदु इंदुमती इंद्रजित इंद्रा इक्बाल इन्द्र इन्द्रावती इब्राहिम इमरान इमराना इम्तियाज इरफान इरफाना इरवु इरशाद इशरत " +
  "इश्वर इसरत इसलाम इस्माइल ईडीटी ईश्वरी ईुमार उइके उके उड उड्के उत्पल उदीत उद्दिन उन्निकृष्णन उपाध्याय उपेन्द्र उमराणी उमा उमाकांत उमिरला उमेश उरपा उराओ " +
  "उराव उर्मित्रा उर्मिला उर्मीला उशराणी उषा उषाबेन उस्मान ऋशिदेव ऋषि एंजेल एंटन एंटोनी एकका एट्टु एडविन एनकतेश्वरलु एमके एलिजाबेथ एलेक्स एल्लम्मा एवमर " +
  "एसमीन एस्टर एस्टो ऐल ऐशथ ऐशा ऑगस्टिन ओटरु ओटो ओट्स ओमकार ओमप्रकाश ओराओ ओलेती औतार कं कंचन कंचला कंजरिया कंतिलाल कंमारी कटियार कट्टी कडाली कडिर कणक " +
  "कत्तिमणि कनकदुर्गा कनणी कनुभाई कन्नन कन्नु कन्या कपिलाबेन कभि कमता कमलम्मा कमलव्वा कमला कमलाबेन कमलेश कमार कम्बरा कम्रून कयाथ्री करण करनैल करमजीत कररी " +
  "कररे करामाली करिगर करिमा करीम करुणाकर कर्ण कर्मकार कलाबाइ कलाल कलावती कलिता कलीम कलै कल्लप्पा कल्लाव्वा कविथा कस्तूरी कांकुबेन कांत कांता काकोली काजल " +
  "काजा काजोल काडु काणोजिया कानवार कानी कानु कान्ति कामबले कामिनी कामुबेण कामेश्वर काम्बले काय कारेन कार्थी कालिंदी कालिपद काळू काळो कावार काविता कावीता " +
  "काशमीरा काशिनाथ काशिबेन काशीबाई काश्यप कासिम कासेम काहर किशुन किशोरभाई किस्क किस्कु कीरंजीत कुंटला कुंती कुंबरा कुंम्भकार कुंवर कुई कुजुर कुट्टी कुदरी " +
  "कुन्डू कुबेर कुमभार कुमार कुमारी कुम्मारी कुरियन कुरी कुरु कुरुवा कुरेशी कुलंथाई कुलदीश कुलविंदर कुलसम कुवार कुशवाहा कुशामा कुशुम कुश्वाह कुसुम " +
  "कुसुमबेन कुसुमा कूंडलिक कूंभारे कूमावत कूसमा कृमरी कृष्णकुमारी कृष्णप्पा कृष्णवेणी कृष्णाबाई केंट केतवथ केना केन्द्रे केपी केया केरे केवट केशर कैनर " +
  "कोंडेटि कोकाटे कोकिलाबेन कोटडिया कोटेश्वर कोठवाला कोडी कोण्डा कोतायह कोथा कोनाई कोनिका कोबिता कोमर कोमला कोम्मु कोलकर कोल्लु कोसर कौर कौशल्या कौशिक " +
  "कौसर क्यन्ती क्याडम क्रांति क्रिशन क्रिस्टिना क्रीष्णावती खटुआ खण्डेलवाल खतून खदीजा खरे खलखो खलीद खलील खांट खाजाबी खाजी खातूल खादर खानां खासिम खुश्बु " +
  "खूमण खेम खेमा खोगेन खोत गंगम्मा गंगवार गंगव्वा गंगाधर गंगाबाई गंगाराम गजभिये गजानन गजूला गडदे गड्डम गणपत गदी गवदे गवाइ गांगाबेन गांगुबाई गांडला गाजला " +
  "गादेकर गानी गामित गामी गायकवाड गायत्री गाविट गिते गिरजा गिरधारी गिरी गिरीधर गिरीश गीता गीतांजली गीताबेन गुंज्जा गुजर गुद्दी गुफरान गुबला गुरदीप गुरदेव " +
  "गुरप्रीत गुरमेल गुरलीन गुरव गुरविंदर गुर्जर गुर्जित गुर्मीत गूंड गूलम गैट गॉड गोएल गोतमी गोप गोपिका गोपीनाथ गोबिंद गोमतीबेन गोयल गोरख गोराई गोरे गोले " +
  "गोल्ला गोल्लापल्ली गोवाला गोविंद गोविंदभाई गोवेकर गोहिल गोहेळ गौड गौडा गौदारा गौरंग गौरम्मा ग्यारसी घनश्याम घासी घोराई चंचला चंदना चंदर चंदा चंदाबी " +
  "चंद्रकला चंद्रण चंद्रवंशी चंद्रवती चंद्रशेखरन चंद्रिकाबेन चंद्रैया चकमा चक्का चक्रधर चक्रबस्ती चटाजी चतार चनगोंडा चन्द्रिका चमकौर चमन चमी चम्पा " +
  "चम्पाबेन चरन चरी चलावादी चांडू चांद चाकाली चारंजीत चार्ल्स चावडा चावण चिंटकिंदी चिंटाला चिनागुंडी चुनारा चूडासामा चेतान चेत्री चेरीयान चैताली चोते " +
  "चोबी चौगला चौगले चौगुले चौबे छक्को छाब्रा छोटु छौहान जगताप जगदाले जगदीप जगदेव जगन जगसीर जडाव जण जण्णी जतिंदर जनगा जननी जनव्वा जना जनाबाई जनार्दन " +
  "जब्बार जमखंडी जमतिया जमना जमादार जमाल जमील जमीला जमुना जयंत जयंतिभाई जयगश्री जयन जयपाल जयप्रकाश जयम्मा जयराम जयलक्ष्मी जया जयाबेन जयेश जयेशभाई जरनैल " +
  "जरीना जलाल जलील जल्ला जशुबेण जशोदाबेन जसवंत जसविंदर जसवीर जस्बीर जहरा जांगिड जांन जांनसन जाकब जाडेजा जाफर जामिर जावेद जाशिबेन जाहन जाहनारा जाहा जाहिदा " +
  "जाहिर जाहेद जिजाबाई जिजी जीअन जीतेंद्र जीनत जुबेदा जुबैदा जुली जुलेखा जुही जेना जेम्स जेयराज जै जैंसी जैनापुर जैनामा जैसवाल जैस्मीन जॉन जॉय जॉयदेव " +
  "जॉर्ज जोरिना जोसफ जोसे जोहरा जोहान ज्योति ज्योत्मा ज्योत्सना झरना झर्ना झां झांला झुनी झुमा झूबेर झेवियर टंती टड टराल टाटा टिग्गा टिलक टुरी टूडू टेकेम " +
  "टेरांग टैंड्री टॉप्पो टॉम टॉमर टोनी ट्ट ट्रिपाठी ठाकोर ठाक्रे ठोंबरे डंगर डट डाफदार डामोर डायाना डायाबेन डायास डावर डिंपल डीस डुगी डुबेय डुल डुले डेका " +
  "डेब डेल डेविड डेहरिया डैनियल डैश डोटम डोडामनी डोमा डोमिनिक डोली ड्रेमा तडवी तनवीर तनुज तपन तपस तरनुम तरुण तलपडा तलवरा तलारी तल्लुरी तसलीम तांबोली " +
  "तानजी ताबस्सुम तामांग तायव्वा तारफदर तारापद ताराबाई तालिब तालुकदार ताहिरा तिर्की तीरथ तीवारी तुलासा तूना तेली तौहीद त्यागी त्रषि त्रिलोक त्रिलोचन " +
  "त्रिवेणी थनेश्वर थस्नी थान थापा थिक थिरुमलै थिलिप थु थुलसी थोराट दक्षबेन दग्डु दत्तात्रय दत्तु दनीश दमयन्ती दयानंद दयाल दरेकर दर्शना दलई दलवायी दलुई " +
  "दविंदर दशरथ दशरथभाई दाभि दालवी दासरी दाहिबेन दिंगबर दिक्षित दिगंबर दिनेश दिलबग दिव्या दीक्षा दीन दीनबंधु दीपंकर दीपक दीपा दीपाली दीपेंद्र दीप्ति " +
  "दीवाकर दुज्योधन दुन्दाप्पा दुरै दुर्गेश दुलारी दुलाल देइ देबजनी देबबार्मा देबाशिष देबेंद्र देवकर देवकी देवनाथ देवम्मा देवरम देवराव देवशर्मी देवांती " +
  "देवानंद देविदाश देवी देवेंद्र देवेश देहुरी दैवी दोरगे दोळू दौलत द्रौपदा द्विवेदी धनगार धमेन्द्र धम्मपाल धर धरम धर्मवीर धर्मा धर्मिष्ठाबेन धर्मेन्द्र " +
  "धानापाल धीमान धीरेंद्र धुर्वे धूले धोंडिबा धोट्रे धोळी नक्का नक्षर नग नगेंद्र नजमा नजरा नजामुल नजिया नजीर नदाफ नदीम नन नन्द नन्दिनी नन्ननवरे नबीसा " +
  "नमिता नम्बरु नयनाबेन नर नरगेश नरजरी नरसम्मा नरायनम्मा नरेंद्र नरेश नलिनी नल्ला नवनीत नवप्रीत नविन नसर नसरीन नसीम नसीमा नाइक नाग नागमणि नागम्मा नागर " +
  "नागराजु नागलक्ष्मी नागेश्वर नाचियार नाजिया नाजीर नाथ नाथा नाथु नाबायन नामदेव नायका नायक्कर नायगी नायाब नायिका नारायणन नासरीन नासिर नाहक नाहिद निकम् " +
  "निखिल निताई नितिन नितेश नित्या निथिन निनगप्पा नियाज निरंजन निर्मला निलिमा निलेश निलेशभाई निवेदिता निशा निशाद निसर नीटा नीटु नीथु नीमाइ नीरज नीरा नीरू " +
  "नीलम नीलमबेन नीलम् नीलम्मा नीलव्वा नीलु नीसा नूका नूर नूरजहां नेम्बरु नेशा नेसा नेहल नेहा नैंसी नैकरा नैदु नैम नौशाद पंचाल पंजा पंडेय पंड्या पंदी पटरा " +
  "पटेल पट्टनशेत्ती पट्टार पठान पढियार पतिमा पदम पद्मा पद्मावती पप्पू परगोडा परतेती परनीत परमजीत परमानंद परमार परमेश्वर परमेेश्वरन परवेज परशुराम परस " +
  "परामर परामाणिक परावती परिडा परिमल परिहार परीत परुल परेरा परेशभाई पर्देशी पर्वतम्मा पल्लवी पल्ला पल्ली पळ पवनी पवार पसुपुलेती पांडप्पा पांडव पांडियन " +
  "पांडीयन पांडुरंग पागी पाजनी पाटिल पाठाक पाडेकर पाणी पाणु पातासी पातोले पाधान पापिया पारिख पार्थ पालो पावती पाशा पासवान पाहन पिंकी पिंग पिंग्की पिंटु " +
  "पिचै पित्तला पिपालिया पिया पिल्ली पिल्लै पीटर पुणम पुत्ता पुनीबेन पुरुषोथमन पुल्लम्मा पुश्पा पुश्पेन्द्र पुष्पा पुष्पाबेन पुष्पेन्द्र पु्तुल पूजारि " +
  "पूजारी पूनम पूष्पलता पेऊ पेक पेकम पेमा पेरिया पेरुमाल पैरख पॉल पोद्दार पोपट पोम्पा पोरावाल पोलम्मा प्यारी प्यारे प्रजापत प्रजापति प्रजेश प्रज्ञा प्रणव " +
  "प्रणिता प्रताप प्रतिमा प्रतीभा प्रदीप प्रफुल प्रभती प्रभवति प्रभा प्रभाकरन प्रभाबेन प्रभासिनी प्रमाणिक प्रमिता प्रमिला प्रमोद प्रल्हद प्रविणभाई प्रविन " +
  "प्रवीणा प्रवीर प्रसांती प्रसेनजित प्रह्लाद प्रातमा प्रिंस प्रिन्चि प्रिया प्रियांका प्रीती प्रीमा प्रुन्था प्रेमलता प्रेमिला फकीरप्पा फकीरा फतिक फतेमा " +
  "फरजाना फरहना फरहा फरिदौस फरीद फरीदा फरूक फर्नाण्डेस फातमा फातिमा फाथिमाथ फायजान फारुक फिरोजा फिरौज फिलिप फिलोमिना फुलमानि फूला फूलो फेरन फै फैसल फ्रे " +
  "बंगर बंडिवड्डार बंशी बगवन बजरंग बडीगर बति बद्री बनवारी बनामली बनू बन्दना बन्दाना बन्धु बपुराव बबली बबिता बब्लु बयी बरला बराल बरीशा बरैया बलकार बलजीत " +
  "बलदेव बलबीर बलराम बलविंदर बलवीर बलाजी बलीराम बलेकुंद्री बशा बसंती बसम्मा बसुदेव बहादुर बहेरा बांडी बाइगा बाई बागडी बागडे बागेवाडी बादामी बानू बानो " +
  "बापोन बाबन बाबुराम बाबूराव बामणिया बाम्भणिया बारभुय्या बारमन बारिक बारिया बारुई बारूआ बारो बालक बालराम बालव्वा बाला बालासाहेब बालिया बालु बासंती " +
  "बासवराज बासुमतारी बासू बिंडा बिंद बिकश बिक्रम बिजय बिजॉय बिनीत बिनू बिनोद बिपिन बिप्लव बिबिजान बिमल बिमला बिरसा बिरादर बिरेंद्र बिलाल बिश्वजीत बिश्वाल " +
  "बिश्विस बिष्ट बीगम बीना बीबी बीलगी बीवि बुधनी बेअंत बेओबा बेओया बेखा बेग बेगम बेगा बेती बेदा बेन बेनुका बेपरी बेबी बेरा बेसरा बैथा बैद्य बैरवा बैश्य " +
  "बोडी बोड्डू बोधी बोया बोरसे बोर्कर बोसक बोसे बौरी ब्याकोड ब्यानाजी ब्रजेश ब्रह्म ब्रिजेश भंगी भंजत्री भंडेरी भंवार भगवत भगीरथी भन्वरी भरत भरतभाई भरवाड " +
  "भर्गव भर्तवाज भलीया भवना भवर भवेश भागु भाग्यश्री भाजन भाठिया भाठीया भानुबेन भानुमती भानुशाली भाभोर भालावी भालेराव भावनाबेन भिकाजी भिक्कु भिक्खु " +
  "भिखाभाई भीमप्पा भील्ल भुइयां भुई भुक्य भुमिया भुरिया भुवन भुशन भूए भूणा भूप भैरु भोइर भोलेनाथ भोळा भोसाले भौ भौमिक मंगम्मा मंगली मंगियो मंजीत मंजुनाथ " +
  "मंजुराणी मंजुला मंजुलाबेन मंजुश्री मंडाल मंतला मंदाकिनी मंसूर मकनादर मकबूल मकवाणा मग्रे मजदा मजूमदर मटी मठपति मणा मणिक मत्तुम मथा मथी मथूरा मद मदन मदर " +
  "मदवी मदान मदारी मदीना मदेवी मधुकर मनजु मनजुला मनजूर मनप्रीत मनसुखभाई मनसूरी मनिक्कम मनिबेन मनिषा मनीषाबेन मनोजर मनोजा मनोरमा मन्तु मन्नेम ममता ममताबेन " +
  "मयंक मरंग्मय मरकाम मरांडी मरियम मरीयम मरीहम मरुती मरोटी मल मलकीत मलर मला मलिक मल्लय्य मल्लव्वा मल्ला मल्लाप्पा मल्लिक मल्लिकार्जुन मल्लु मसाराम मसिह " +
  "मस्तान महंत महबूब महम्मद महात महादेव महानंदा महानतेश महान्री महापात्र महाले महावार महिंदर महिपाल महीडा महेशभाई महेश्वरी मह्मद मांझी मांडाळ मांडाळे " +
  "माइकल माइति माइदा माईदीन मागुल मागेश्वरी माची माछर माजझी माजिद माजी मादू माधो मानकर मानजी मानिता मामनी मामिता मामिदी मायरानी मायव्वा माया मार मारक " +
  "मारवी मारिया मारी मारीम्मा मारीयव्वा मार्जिना मार्जीना मार्टिन मालाकार माली माल्टी माल्ती मावी माहतो माहान्ति मिटा मिट्टा मिताली मित्ताल मिथलेश मिनती " +
  "मिनतू मिनाक्षी मिन्ज मिया मियान मिर मिराबाई मिल्त्री मींटा मीणु मीना मीया मीरा मुंटा मुंडे मुंदा मुकेश मुकेशभाई मुक्ता मुखाजी मुख्तर मुगमथु मुजवर " +
  "मुण्ना मुत्तव्वा मुत्ताप्पा मुत्थू मुनि मुनीश मुन्ना मुन्नी मुबारक मुबिना मुमताज मुर मुरथी मुरमु मुरली मुराकुते मुरारी मुर्थ्य मुर्म मुलाणी मुल्गा " +
  "मुल्तानी मुल्ला मुस्तफा मुस्ताक मुह मु्कुंद मूले मेंका मेकला मेघवाल मेट मेन्दे मेर मेराज मेरिन मेरी मेवा मेश्रं मेस्त्री मेहरा मैगी मैथ्यू मैथ्यूज " +
  "मैना मैरी मैरीकुट्टी मोंटु मोइदीन मोकाशे मोण्टी मोतिलाल मोदी मोनिका मोनिशा मोनु मोनोरंजन मोमिन मोमेना मोयना मोरी मोरे मोल्या मोल्ला मोहनन मोहनभाई " +
  "मोहनी मोहन्ट मोहमद मोहम्मद मोहिते मोह्द मौर्य मौसुमी यदम्मा यदुवंशी यर्लगड्डा यल्लाव्वा यशोदा याः यामनप्पा याल्लप्पा याश्वंत यासीन यास्मिन यास्मीन " +
  "युनुस युवराज येना योगिता योगेंद्र योगेश योगेश्वर रंगनाथ रंजनबेन रंजना रंजित रंजीथ रंजु रक्साना रगुमान रजम्मा रजिया रजीय रजेंद्रन रजेश्वरी रजेस्वरी रजो " +
  "रज्जाक रणछोडभाई रणपरिया रतनबेन रति रत्नव रत्नी रनु रबरी रबीना रमन रमनजनेयुलु रमनम्मा रमनाथ रमराज रमा रमाकांत रमिला रमु रमेशभाई रम्भा रम्या रव रवजीभाई " +
  "रवनीत रवा रविकुमार रविन्द्र रवीना रशमी रशिता रशीदा रश्मिता रसीदा रसूल रहमत रहिम रहिमा रहिमान रांजिता राओ राकेश राघवन राघुवंशी राजक राजकुमारी राजन " +
  "राजनी राजपति राजबांशी राजभर राजमती राजराम राजवार राजवीर राजशेखर राजश्री राजिंदर राजिया राजीव राजुभाई राजू राजेन्द्र राजेश राजेशकुमार राजेशभाई राजेश्वर " +
  "राजेश्वरी राठवा राठोड राणा राधा राधाकृष्ण रानो राबिया राम रामकृष्ण रामचंद्र रामजतन रामजी रामदेवी रामनगौड रामना रामनैया रामभाउ रामरती रामवती रामसेवक " +
  "रामाणी रामावती रामाशिश रामासामी रामिला रामु रामुडु रामुलू रामेश रामेश्वर रामेश्वरी रायिस रारा रावजी रावू राहांगडाले रिंकी रिचर्ड रिजया रिजवान रिजवाना " +
  "रितेश रिनचिन रियांग रियाज रिहाना रीणा रीता रीना रीमा रुकशना रुक्मिणी रुक्षार रुखसाना रुना रुप रुपन रुपाली रुबिना रुबिया रुमकी रुल रूपा रूपेन्द्र रूपेश " +
  "रूबी रूमा रूवी रेगिना रेजिना रेणु रेनुका रेबेका रेवती रेष्मा रेहाना रैचल रैना रैम्बु रैसा रोकीया रोजी रोतो रोबिना रोमार रोस्लिन रोहिणी लंका लक्षर " +
  "लक्ष्मनभाई लक्ष्मम्मा लक्ष्मय्य लक्ष्मी लक्ष्मीदेवी लक्ष्मीबई लक्ष्मीबेन लखन लखबीर लखवीर लज्जा लतीफ लमानी ललाबी ललित ललिता लल्लू लसकर लाकडा लाखनि लाड " +
  "लात्स लान लाला लाली लाल्टी लाल्टू लिंगम्मा लिंगय्या लिंसी लियाक्त लिलावती लिली लिसी लीलावती लेखराज लेचुमी लेन्का लेपचा लेयेक लैला लॉरेंस लोकनाथ " +
  "लोकेंद्र लोकेश लोखांदे लोढी लोथा लोबो वंकर वंदना वड्डार वढेरी वती वनिता वनो वमन वरलक्ष्मी वरुण वर्गीस वर्षाबेन वर्सा वली वलीबेन वल्लुरी वळवी ववीता " +
  "वसंतबेन वसनबेन वसीम वहीद वा वाकोडे वाघमारे वाघरी वाचानी वाटी वाणी वादिवु वानखेडे वानन वाय वालिकार वासंती वासावा वासुदेव वाहीद विक्टर विक्रम विग्नेश " +
  "विजया विजेंद्र विठ्ठल विणया विनिता विनोथ विनोद विनोदभाई विन्सेंट विपिन विभा विमल विमला विमलेश विरेश विलास विल्सन विश्वकर्मा विश्वजीत विषाल विष्णोई " +
  "वीडु वीमलबाई वीरम्मा वीरेंद्र वेंकट वेंकटम्मा वेंकटाय्य वेंकटालक्ष्मी वेंकटेश्वरलु वेंकट्राव वेंकन्ना वेंकेयम्मा वेगम वेद वेमूला वेलु वेल्लाई व्यांकट " +
  "शंकरभाई शंकरी शकीर शकील शकुंतला शक्य शण्मुख शन शफी शफीक शबनम शबाना शबीना शब्बीर शमशाद शमार शमीना शमीम शमीमा शम्भु शम्मा शरदाबेन शरन शरमी शरिफ शरिफा " +
  "शहनाज शहा शहाना शहीदा शा शांता शांताबाई शांताबेन शाकिरा शाकिला शादब शान्ताराम शान्तिलता शाबर शामा शारानप्प शारोन शालिनी शालू शाशांक शाशीकला शाहजाद " +
  "शाहनवाज शाहिद शाहिना शाहिस्ता शिंदे शिखा शितोले शिम्पी शिरसाट शिल शिला शिवगौडा शिवम शिवलीला शिवानंद शीबा शीला शीलेम शीवराम शीवान शीष शुद्धोधन शुभम " +
  "शुभेन्दु शुशीला शे शेंडे शेक शेख शेफाली शेलके शेलर शैख शैलजा शैलेंद्र शैलेश शैलेशभाई शैस्ता शोभाबाई शोरमी शोवराणी शौकत शौखीन शौशिला श्यामपद श्यामल " +
  "श्यामली श्यामवती श्यामा श्रवणि श्रिनु श्रीनिवासराओ श्रीनिवासा श्रीनिवासुलु श्रीनु श्रीपति श्रीमंत श्रीमती श्रीवास्तव संगिता संगीताबेन संगीथा संजना " +
  "संजिव संजीत संजीव संजु संतारा संती संतोषी संथोष संदीप संभजी सऊ सकिना सकीला सकु सक्कुबाई सक्या सक्सेना सचिन सजल सजान सतनाम सतप्पा सतिश सती सतीश " +
  "सतेन्द्र सत्य सत्यनारायण सत्यवती सत्यावती सत्येंद्र सथी सदम सदानंद सदाशिव सद्दाम सनजु सनत सनदी सनन्तरा सनमुख सनातन सनेही सन्था सन्थी सफिया सबित्रि " +
  "सबिधा सबिना सबिरा सबिहा सबीता सबीर समन्ता समरेश समाद समिता समिरन समी समीना समीम समीर सरण सरदार सरफराज सरला सरवणन सरा सरिता सरोज सरोजा सर्मिला सर्वेश " +
  "सर्वैया सलिहा सलीम सलीमा सलुंखे सल्मा सवंत सविता ससी सहदेव सहनी सहा सहाना सहाया सह्नज सांगमा सांगीता सांतु सागोलसेम साघीर साजिद साजिया साजी साजीथा " +
  "सातपूते सादिक साना साब साबा साबिया साबु सामुएल सायमन सायम्मा सायर सारथ सारस्वती सारिफ सारीका सारु सार्डा सालिमा सालुंके साल्वे साव सावक सावित्री साह " +
  "साहय साहिद साहिदा साहु साहेब सिंकर सिंग सिंगहल सिकन्दर सिद्धप्पा सिद्धिकी सिद्रम सिन्देर सिपाई सिमर सिमरन सिमाबेन सिम्हाचलम् सिया सियामाला सिराज " +
  "सिरानी सिरिषा सिलुवै सिह सीताराम सीमता सुंदरम् सुंदरम्मा सुंदरी सुकंत सुकदेव सुकन्या सुकांत सुकांती सुकी सुखदेव सुगंधा सुगना सुग्रीव सुजा सुजान सुजित " +
  "सुझित सुणा सुतर सुद सुधांशु सुधामा सुनिता सुनीता सुनीती सुनीथा सुनील सुनैना सुप्रिया सुफिया सुबल सुबहान सुब्रत सुब्राओ सुभद्रा सुभाष सुभास सुभेन्दु " +
  "सुमथी सुमलथा सुमित सुमित्र सुमित्रा सुमी सुरंद सुरज सुरेंद्र सुरेश सुरेशभाई सुलतान सुलताना सुलेखा सुलेमान सुलोचन सुशील सुशीला सुषंत सुष्मा सुसम्मा " +
  "सुहारा सूत्रधर सूमंत सूर्यवंशी सेक सेख सेथ सेन्तामिज सेन्तिल सेन्पागा सेबती सेमा सेय्यथु सेरीना सेलवन सेलवी सेल्मा सेल्वम सेवियार सैडुलु सैदम्मा सैदा " +
  "सैनी सैबल सैयथ सैयद सैय्यद सैलो सॉलकी सोडन सोढा सोनकर सोनम सोनलबेन सोनवणे सोनिया सोनी सोनु सोपण सोभना सोम सोमभाई सोमा सोमीबेन सोलंकी सोहन सौदागर " +
  "सौदामिनी सौरव स्टीफन स्नेहा स्मिथा स्मेह स्यारा स्वप्ना स्वर्णकार स्वर्णम स्वाति स्वाती स्वेता स्वैन हंगरगी हंसदा हंसबेन हंसा हक हज्रा हडापद हणमंथा " +
  "हनामंत हनामप्पा हनामव्वा हनिफ हनुमान हफिज हमीद हरजिंदर हरधन हरप्रिया हरबंस हरिजन हरिपाद हरीश हरीहार हरेंद्र हर्प्रीत हर्मिंदर हर्षदभाई हलीमा हलोई " +
  "हल्पती हल्ली हसंना हसमुखभाई हसीन हांताल हाओकिप हादिमणी हानीफा हाफिजा हामिदा हालदार हाशमी हासिना हासिब हिनाबेन हिमांशु हिमानी हिरेमथ हीरा हीरालाल हुगर " +
  "हुड्डारा हेग्डे हेतलबेन हेमराज हेमराम हेमलता हेरा हेलवरा हैदर हॉसदा होटा होसामनि होसेन "
);
export const DEVANAGARI_WEAK = set(
  "अंकित अंकुर अक्षय अख्तर अग्रवाल अजय अजित अतुल अत्तर अधिकारी अनंत अनन्त अनीश अनुज अनुप अनुपमा अनुराग अनुराधा अन्नपूर्णा अप्पा अबिदा अबू अब्बास अमजद अमर " +
  "अमरनाथ अमीर अमृत अमृता अरविंद अरुण अर्चना अलका अली अल्का अवस्थी अहमद आकाश आचार्य आदर्श आदि आरती आरा आशा इकबाल इमाम इला इसाक इस्लाम उत्तम उदय उमर ऋतु " +
  "एक एकता एच एन एम कडप्पा कदर कन्हैया कपिल कपूर कमत कमल कर करम करमा करी करुणा कल कलम कला कल्पना कल्याण कल्याणी काजी कान कार्तिक कालिदास काली काले काशी " +
  "किरण किशन किशोर किसान की कुमारन कुम्हार कुलकर्णी कुशल कृष्ण कृष्णन के केदार केला केवल केशव केसर केसरी कैलाश कोंकणी कोमल कोयल कोर कोरी कोल कोला कोली " +
  "कौशल क्रिष्णा खा खान खुशबू गंगा गजेंद्र गणपति गणेश गर्ग गली गाजी गायन गारी गिरिजा गीरा गुडिया गुप्त गुप्ता गुरु गुलशन गुलाब गुलाबी गोंड गोकुल गोपाल " +
  "गोपी गोमती गोर गोस्वामी गौरव गौरी ग्रेस घोष चंचल चंदन चंद्र चंद्रशेखर चक्रवर्ती चमेली चांदनी चिंता चित्रा चिन्ना चेतना चेन चैतन्य चौधरी चौरसिया चौहान " +
  "छवि छाया छेत्री छोटी जंग जगदीश जगन्नाथ जनकी जय जयंती जयश्री जवाहर जसप्रीत जहांगीर जाकिर जाधव जिग्नेश जितेंद्र जी जीत जीवन जैन जोगी जोशी ज्ञान " +
  "ज्ञानेश्वर टी ठाकर ठाकुर डी डू डेव डॉली डोंग्रे डोडिया डोम ड्यू तमिल तांबे ताज तारा तिरुपति तुकाराम तुलसी तेज त्रिपाठी त्रिवेदी था थि थॉमस दत्ता दरजी " +
  "दर्शन दलाल दहिया दार दास दिनकर दिलीप दी दीप दीपिका दीवान दुर्गा देव देशपांडे देशमुख देसाई धनराज धरा धर्म धान धीरज नंदन नंदा नंदी नगा नजर नजरूल नन्ही " +
  "नबी नम्रता नरगिस नवाब नवीन नाम नायक नायर नारायण नाल नितीश निधि निर्मल निवास निहाल नीला नुसरत नेगी पंकज पंडित पंत पति पत्नी पदवी पनीर परब परवीन पवन पा " +
  "पांडा पांडे पाटील पान पार्वती पाल पास पी पुजा पुराण पुरुषोत्तम पुरोहित पूजा पूर्णिमा पेन प्रकाश प्रतिभा प्रतीक प्रतीक्षा प्रधान प्रभाकर प्रभात प्रभु " +
  "प्रवीण प्रवेश प्रशांत प्रसन्ना प्रसाद प्रीत प्रीतम प्रीति प्रेम प्रेरणा फुल फूल फ्रांसिस बंजारा बंसल बट्टी बडी बप्पा बबूलाल बल बशीर बहु बहुबली बाग बाघ " +
  "बादल बानी बाबुल बाबू बारी बारोट बार्षा बालकृष्ण बाली बावा बिंदु बिजली बिन बिहारी बी बुर्रा बृज बेला बेहरा बोरा बोस ब्यूटी भंडारी भक्त भगवती भगवान भट्ट " +
  "भट्टाचार्य भवन भवानी भाई भाग्य भाट भाटी भानु भारती भावना भास्कर भिमसेन भिल भीम भीमराव भीमा भूटिया भूपेंद्र भूरी भोसले मंगल मंगला मंगेश मंडल मधन मधु " +
  "मधुरी मधुसूदन मन मनना मनीष मनु मनोज मरिना मल्लिका महा महाजन महादेवी महाराज महाराणा महालक्ष्मी महावीर महिमा महेंद्र महेश मांग माधव माधवन माधवी मान मानस " +
  "मानी माने माल मालवीय मित्रा मिर्जा मिलन मिश्रा मिसाल मिस्त्री मीर मुंशी मुखिया मुरुगन मुहम्मद मूर्ति मेथी मेहता मेहर मोची मोती मोल मोह मोहन मोहर मोहित " +
  "मौ यमुना यश यादव युगल युसुफ रंगा रंजन रक्षा रघु रघुबीर रचना रजत रणवीर रतन रफी रफीक रबिंद्र रबिंद्रनाथ रबी रमजान रमेश रवि रविंदर रविंद्र रविशंकर रसीद " +
  "रहमान राउत राखी रागिनी राघवेंद्र राघुनाथ राज राजकुमार राजपूत राजा राठौर राधाकृष्णन राधारानी राधिका राधेश्याम रानी रामकुमार रामदास रामप्पा रामराव " +
  "रामाचंद्र रामाराव राय राव रावत राशिद राह राहुल रिचा रिया रुचि रुथ रूप रेखा रेड्डी रेशम रॉबिन रॉय रोज रोशन रोशनी रोहित लक्ष्मण लता लामा लाल लावण्या " +
  "लिंग लीला लेट लोहार वर्ड वर्मा वसंत वाट वार वाला वाली विकास विजय विजयन विजयलक्ष्मी विद्या विधा विनय विनायक विनीत विलियम विवेक विशाल विश्वनाथ विश्वास " +
  "विष्णु वी वीणा वीर वे वेंकटेश वेंकटेश्वर वेट वेल वैभव वैष्णव व्यास शंकर शक्ति शरद शरदा शर्मा शर्मिला शशि शशिकांत शांत शांति शाइला शान्तनु शाम शारदा " +
  "शाह शिप्रा शिबु शिल्पा शिव शिवप्पा शिवप्रसाद शिवराम शिवशंकर शिवाजी शिवानी शी शीतल शुक्ला शेखर शेट्टी शेर शेष शोभा श्याम श्रवण श्रीकांत श्रीदेवी श्रीधर " +
  "श्रीनिवास श्रुति श्वेता संजय संतोष संध्या सत्तर सत्यम् सत्यानारायण सनी सपना सफी सब सम समर समर्थ सरकार सरस्वती सरोजिनी सलमान सलाम साई साकेत साधना सामी " +
  "सिंधु सिंहा सिद्धार्थ सी सीता सीमा सुंदर सुकुमार सुख सुखविंदर सुचिता सुजथा सुजाता सुदर्शन सुदीप सुधा सुधाकर सुधीर सुनंदा सुनिल सुबोध सुब्रमण्यम सुमति " +
  "सुमन सुरजित सुरेखा सुरैया सुलोचना सूरज सूर्य सूर्यकांत सूर्यनारायण सेन सेवक सोनल सोना सोनार सोनाली सोमनाथ सोरेन सौरभ स्त्री स्मिता स्वप्निल स्वरूप " +
  "स्वामी हबीब हर हरभजन हरी हाजी हिना हुसेन हुसैन हेमंत हेमा "
);

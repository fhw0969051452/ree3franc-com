const locales = ['fr','en','es','de','it','pt','ja','zh','ko','ar','hi','ru','tr','nl','pl','id','th','vi'];
const labels = {
  radial: ['Menu radial','Radial menu','Menú radial','Radialmenü','Menu radiale','Menu radial','放射状メニュー','径向菜单','방사형 메뉴','قائمة دائرية','रेडियल मेनू','Радиальное меню','Dairesel menü','Radiaal menu','Menu kołowe','Menu radial','เมนูวงกลม','Menu hình tròn'],
  ring: ['Carrousel 3D','3D carousel','Carrusel 3D','3D-Karussell','Carosello 3D','Carrossel 3D','3Dカルーセル','3D轮播','3D 캐러셀','دوّار ثلاثي الأبعاد','3D कैरोसेल','3D-карусель','3B karusel','3D-carrousel','Karuzela 3D','Karusel 3D','ภาพหมุน 3 มิติ','Băng chuyền 3D'],
  tranquil: ['Lecture tranquille','Quiet reading','Lectura tranquila','Ruhiges Lesen','Lettura tranquilla','Leitura tranquila','静かな読書','静心阅读','조용한 읽기','قراءة هادئة','शांत पठन','Спокойное чтение','Sakin okuma','Rustig lezen','Spokojne czytanie','Membaca tenang','อ่านแบบสงบ','Đọc yên tĩnh'],
  fade: ['Fondu','Fade','Fundido','Überblenden','Dissolvenza','Dissolver','フェード','淡入淡出','페이드','تلاشي','फेड','Плавный переход','Solma','Vervagen','Przenikanie','Memudar','จาง','Mờ dần'],
  slide: ['Glissement','Slide','Deslizamiento','Gleiten','Scorrimento','Deslizar','スライド','滑动','슬라이드','انزلاق','स्लाइड','Скольжение','Kaydırma','Schuiven','Przesuwanie','Geser','เลื่อน','Trượt'],
  focal: ['Point focal','Focal point','Punto focal','Fokuspunkt','Punto focale','Ponto focal','焦点','焦点','초점','نقطة التركيز','फोकल बिंदु','Точка фокуса','Odak noktası','Focuspunt','Punkt centralny','Titik fokus','จุดโฟกัส','Điểm lấy nét'],
  horizontal: ['Horizontal','Horizontal','Horizontal','Horizontal','Orizzontale','Horizontal','横','水平','가로','أفقي','क्षैतिज','По горизонтали','Yatay','Horizontaal','Poziomo','Horizontal','แนวนอน','Ngang'],
  vertical: ['Vertical','Vertical','Vertical','Vertikal','Verticale','Vertical','縦','垂直','세로','عمودي','ऊर्ध्वाधर','По вертикали','Dikey','Verticaal','Pionowo','Vertikal','แนวตั้ง','Dọc'],
} as const;
export function premiumText(locale: string, key: keyof typeof labels) {
  return labels[key][Math.max(0, locales.indexOf(locale))];
}
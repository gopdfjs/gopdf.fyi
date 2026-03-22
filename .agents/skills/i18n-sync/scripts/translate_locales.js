const fs = require('fs');
const path = require('path');

const dir = '/Volumes/ORICO/ws/prj/systembug/ilovepdf/apps/web/messages';

const translations = {
  de: {
    Tools: { extractImages: "Bilder extrahieren", understandPdf: "PDF analysieren" },
    ToolsCatalog: {
      extractImages: { title: "Bilder extrahieren", homeDesc: "Eingebettete Bilder aus PDF extrahieren", pageDesc: "Alle eingebetteten Rasterbilder mit einem Klick aus PDF-Seiten extrahieren" },
      understandPdf: { title: "PDF analysieren", homeDesc: "PDF-Struktur analysieren", pageDesc: "Detaillierte Strukturmetriken und versteckte Metadaten Ihres PDFs enthüllen" }
    },
    ToolPages: {
      extractImages: { extracting: "Bilder werden extrahiert...", extractAction: "Bilder extrahieren", downloadAll: "Alle Bilder herunterladen ({count})", imageAlt: "Extrahiertes Bild {index} von Seite {page}", noImages: "Keine Bilder in diesem PDF gefunden." },
      understand: { title: "PDF analysieren", description: "Scannen und diagnostizieren Sie Ihr PDF, um unsichtbare Strukturdetails, Bilddaten, Formularhierarchien und Metadaten zu extrahieren.", action: "Datei analysieren", analyzing: "Struktur wird analysiert..." }
    }
  },
  es: {
    Tools: { extractImages: "Extraer Imágenes", understandPdf: "Analizar PDF" },
    ToolsCatalog: {
      extractImages: { title: "Extraer Imágenes", homeDesc: "Extraer imágenes incrustadas del PDF", pageDesc: "Extrae todas las imágenes rasterizadas incrustadas de las páginas del PDF con un solo clic" },
      understandPdf: { title: "Analizar PDF", homeDesc: "Analizar estructura del PDF", pageDesc: "Revela métricas estructurales profundas y metadatos ocultos de tu PDF" }
    },
    ToolPages: {
      extractImages: { extracting: "Extrayendo Imágenes...", extractAction: "Extraer Imágenes", downloadAll: "Descargar Todas Las Imágenes ({count})", imageAlt: "Imagen extraída {index} de la Página {page}", noImages: "No se encontraron imágenes en este PDF." },
      understand: { title: "Analizar PDF", description: "Escanea y diagnostica tu PDF para extraer detalles estructurales invisibles, tamaños de imágenes, jerarquías de formularios y metadatos.", action: "Analizar Archivo", analyzing: "Analizando estructura..." }
    }
  },
  fr: {
    Tools: { extractImages: "Extraire des images", understandPdf: "Analyser le PDF" },
    ToolsCatalog: {
      extractImages: { title: "Extraire des images", homeDesc: "Extraire les images intégrées du PDF", pageDesc: "Extrayez toutes les images matricielles intégrées des pages PDF en un clic" },
      understandPdf: { title: "Analyser le PDF", homeDesc: "Analyser la structure du PDF", pageDesc: "Révélez les métriques structurelles détaillées et les métadonnées cachées de votre PDF" }
    },
    ToolPages: {
      extractImages: { extracting: "Extraction des images...", extractAction: "Extraire des images", downloadAll: "Télécharger toutes les images ({count})", imageAlt: "Image extraite {index} de la page {page}", noImages: "Aucune image trouvée dans ce PDF." },
      understand: { title: "Analyser le PDF", description: "Scannez et diagnostiquez votre PDF pour extraire les détails structurels invisibles, le poids des images, les hiérarchies de formulaires et les métadonnées.", action: "Analyser le fichier", analyzing: "Analyse de la structure..." }
    }
  },
  ja: {
    Tools: { extractImages: "画像を抽出", understandPdf: "PDFを分析" },
    ToolsCatalog: {
      extractImages: { title: "画像を抽出", homeDesc: "PDFから埋め込み画像を抽出", pageDesc: "PDFページからすべての埋め込みラスター画像をワンクリックで抽出します" },
      understandPdf: { title: "PDFを分析", homeDesc: "PDFの構造を分析", pageDesc: "PDFの深い構造指標と隠されたメタデータを明らかにします" }
    },
    ToolPages: {
      extractImages: { extracting: "画像を抽出しています...", extractAction: "画像を抽出", downloadAll: "すべての画像をダウンロード ({count})", imageAlt: "ページ {page} から抽出された画像 {index}", noImages: "このPDFには画像が見つかりませんでした。" },
      understand: { title: "PDFを分析", description: "PDFをスキャンして診断し、目に見えない構造の細部、画像サイズ、フォームの階層、メタデータを抽出します。", action: "ファイルを分析", analyzing: "構造を分析しています..." }
    }
  },
  ko: {
    Tools: { extractImages: "이미지 추출", understandPdf: "PDF 분석" },
    ToolsCatalog: {
      extractImages: { title: "이미지 추출", homeDesc: "PDF에서 포함된 이미지 추출", pageDesc: "클릭 한 번으로 PDF 페이지에서 포함된 모든 래스터 이미지를 추출합니다." },
      understandPdf: { title: "PDF 분석", homeDesc: "PDF 구조 분석", pageDesc: "PDF의 심층적인 구조 지표와 숨겨진 메타데이터를 확인합니다." }
    },
    ToolPages: {
      extractImages: { extracting: "이미지 추출 중...", extractAction: "이미지 추출", downloadAll: "모든 이미지 다운로드 ({count})", imageAlt: "{page} 페이지에서 추출된 이미지 {index}", noImages: "이 PDF에서 이미지를 찾을 수 없습니다." },
      understand: { title: "PDF 분석", description: "PDF를 스캔하고 진단하여 눈에 보이지 않는 구조 세부 정보, 이미지 크기, 양식 계층 구조 및 메타데이터를 추출합니다.", action: "파일 분석", analyzing: "구조 분석 중..." }
    }
  },
  ru: {
    Tools: { extractImages: "Извлечь изображения", understandPdf: "Анализ PDF" },
    ToolsCatalog: {
      extractImages: { title: "Извлечь изображения", homeDesc: "Извлечение встроенных изображений", pageDesc: "Извлекайте все встроенные растровые изображения со страниц PDF в один клик" },
      understandPdf: { title: "Анализ PDF", homeDesc: "Анализ структуры PDF", pageDesc: "Раскрывает глубокие структурные метрики и скрытые метаданные вашего PDF" }
    },
    ToolPages: {
      extractImages: { extracting: "Извлечение изображений...", extractAction: "Извлечь изображения", downloadAll: "Скачать все изображения ({count})", imageAlt: "Извлеченное изображение {index} со страницы {page}", noImages: "Изображения в этом PDF не найдены." },
      understand: { title: "Анализ PDF", description: "Сканирует и диагностирует ваш PDF для извлечения невидимых структурных деталей, размеров изображений, иерархии форм и метаданных.", action: "Анализировать файл", analyzing: "Анализ структуры..." }
    }
  },
  'zh-TW': {
    Tools: { extractImages: "提取圖片", understandPdf: "分析 PDF" },
    ToolsCatalog: {
      extractImages: { title: "提取圖片", homeDesc: "提取 PDF 內嵌圖片", pageDesc: "一鍵提取 PDF 頁面中所有內嵌的點陣圖片" },
      understandPdf: { title: "分析 PDF", homeDesc: "分析 PDF 結構", pageDesc: "深入解析 PDF 的內部結構與隱藏中繼資料" }
    },
    ToolPages: {
      extractImages: { extracting: "正在提取圖片...", extractAction: "提取圖片", downloadAll: "下載全部圖片 ({count})", imageAlt: "從第 {page} 頁提取的圖片 {index}", noImages: "此 PDF 中未找到任何圖片。" },
      understand: { title: "分析 PDF", description: "掃描並診斷您的 PDF，提取不可見的結構細節、圖片體積、表單層級和中繼資料。", action: "分析檔案", analyzing: "正在分析結構..." }
    }
  }
};

for (const [locale, tx] of Object.entries(translations)) {
  const filePath = path.join(dir, `${locale}.json`);
  if (!fs.existsSync(filePath)) continue;
  
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  
  if (!data.Tools) data.Tools = {};
  Object.assign(data.Tools, tx.Tools);
  
  if (!data.ToolsCatalog) data.ToolsCatalog = {};
  if (!data.ToolsCatalog.extractImages) data.ToolsCatalog.extractImages = {};
  if (!data.ToolsCatalog.understandPdf) data.ToolsCatalog.understandPdf = {};
  Object.assign(data.ToolsCatalog.extractImages, tx.ToolsCatalog.extractImages);
  Object.assign(data.ToolsCatalog.understandPdf, tx.ToolsCatalog.understandPdf);
  
  if (!data.ToolPages) data.ToolPages = {};
  if (!data.ToolPages.extractImages) data.ToolPages.extractImages = {};
  if (!data.ToolPages.understand) data.ToolPages.understand = {};
  Object.assign(data.ToolPages.extractImages, tx.ToolPages.extractImages);
  Object.assign(data.ToolPages.understand, tx.ToolPages.understand);

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n');
  console.log(`Fully translated ${locale}.json`);
}

const fs = require('fs');
const path = require('path');
const dir = '/Volumes/ORICO/ws/prj/systembug/ilovepdf/apps/web/messages';

const baseSubpageKeys = {
  reportTitle: "Analysis Report", analyzeAnother: "Analyze Another Document", encryptedTitle: "Document is Encrypted", encryptedDesc: "We detected an encrypted document. Structural analysis is disabled since contents cannot be read.", basicInfo: "Basic Information", fileName: "File Name", fileSize: "File Size", pages: "Pages", page1Dimensions: "Page 1 Dimensions", metadata: "Metadata", metaTitle: "Title", metaAuthor: "Author", metaCreator: "Creator", metaProducer: "Producer", metaCreatedAt: "Created At", internalMetrics: "Internal Structure Metrics", imageStreams: "Image Streams", rawImageSize: "Raw Image Size", formXObjects: "Form XObjects", fontDeclarations: "Font Declarations"
};

const defaultEnTranslations = {
  Tools: { extractImages: "Extract Images", understandPdf: "Understand PDF" },
  ToolsCatalog: {
    extractImages: { title: "Extract Images", homeDesc: "Extract embedded images from PDF", pageDesc: "Extract all embedded raster images from PDF pages in one click" },
    understandPdf: { title: "Understand PDF", homeDesc: "Analyze PDF structure", pageDesc: "Reveal deep structural metrics and hidden metadata about your PDF" }
  },
  ToolPages: {
    extractImages: { extracting: "Extracting Images...", extractAction: "Extract Images", downloadAll: "Download All Images ({count})", imageAlt: "Extracted Image {index} from Page {page}", noImages: "No images found in this PDF." },
    understand: { title: "Understand PDF", description: "Scan and diagnose your PDF to extract invisible structural details, image payloads, form hierarchies, and metadata.", action: "Analyze File", analyzing: "Analyzing structure...", ...baseSubpageKeys }
  },
  ToolCommon: {
    DropZone: { clickToSelect: "Click to select", orDragDrop: "or drag & drop", pdfOnly: "PDF files only" }
  }
};

const translations = {
  'en-US': defaultEnTranslations,
  'en-GB': defaultEnTranslations,
  'en-CA': defaultEnTranslations,
  'zh-CN': {
    Tools: { extractImages: "提取图片", understandPdf: "分析 PDF" },
    ToolsCatalog: {
      extractImages: { title: "提取图片", homeDesc: "提取 PDF 内嵌图片", pageDesc: "一键提取 PDF 页面中所有内嵌的光栅图片" },
      understandPdf: { title: "分析 PDF", homeDesc: "分析 PDF 结构", pageDesc: "深入解析 PDF 的内部结构与隐藏元数据" }
    },
    ToolPages: {
      extractImages: { extracting: "正在提取图片...", extractAction: "提取图片", downloadAll: "下载全部图片 ({count})", imageAlt: "从第 {page} 页面提取的图片 {index}", noImages: "未在此 PDF 文件中找到任何图片。" },
      understand: { title: "分析 PDF", description: "扫描并诊断您的 PDF，提取隐形的结构细节、图像体积、表单层级和元数据。", action: "分析文件", analyzing: "正在分析结构...", ...baseSubpageKeys, reportTitle: "诊断报告", analyzeAnother: "分析另一份文档", encryptedTitle: "文档已加密", encryptedDesc: "检测到加密文档。由于内容不可读，结构分析已被禁用。", basicInfo: "基本信息", fileName: "文件名", fileSize: "文件大小", pages: "总页数", page1Dimensions: "第 1 页尺寸", metadata: "元数据", metaTitle: "标题", metaAuthor: "作者", metaCreator: "创建者", metaProducer: "生成器", metaCreatedAt: "创建时间", internalMetrics: "内部结构指标", imageStreams: "图像流", rawImageSize: "原始图像总大小", formXObjects: "表单嵌套 (Form XObjects)", fontDeclarations: "字体声明" }
    },
    ToolCommon: {
      DropZone: { clickToSelect: "点击选择", orDragDrop: "或拖拽文件到此处", pdfOnly: "仅限 PDF 文件" }
    }
  },
  de: {
    Tools: { extractImages: "Bilder extrahieren", understandPdf: "PDF analysieren" },
    ToolsCatalog: {
      extractImages: { title: "Bilder extrahieren", homeDesc: "Eingebettete Bilder aus PDF extrahieren", pageDesc: "Alle eingebetteten Rasterbilder mit einem Klick aus PDF-Seiten extrahieren" },
      understandPdf: { title: "PDF analysieren", homeDesc: "PDF-Struktur analysieren", pageDesc: "Detaillierte Strukturmetriken und versteckte Metadaten Ihres PDFs enthüllen" }
    },
    ToolPages: {
      extractImages: { extracting: "Bilder werden extrahiert...", extractAction: "Bilder extrahieren", downloadAll: "Alle Bilder herunterladen ({count})", imageAlt: "Extrahiertes Bild {index} von Seite {page}", noImages: "Keine Bilder in diesem PDF gefunden." },
      understand: { title: "PDF analysieren", description: "Scannen und diagnostizieren Sie Ihr PDF, um unsichtbare Strukturdetails, Bilddaten, Formularhierarchien und Metadaten zu extrahieren.", action: "Datei analysieren", analyzing: "Struktur wird analysiert...", ...baseSubpageKeys, reportTitle: "Analysebericht", analyzeAnother: "Anderes Dokument analysieren", encryptedTitle: "Dokument ist verschlüsselt", encryptedDesc: "Wir haben ein verschlüsseltes Dokument erkannt. Die Strukturanalyse ist deaktiviert, da der Inhalt nicht gelesen werden kann.", basicInfo: "Basisinformationen", fileName: "Dateiname", fileSize: "Dateigröße", pages: "Seiten", page1Dimensions: "Abmessungen Seite 1", metadata: "Metadaten", metaTitle: "Titel", metaAuthor: "Autor", metaCreator: "Ersteller", metaProducer: "Produzent", metaCreatedAt: "Erstellt am", internalMetrics: "Interne Strukturmetriken", imageStreams: "Bild-Streams", rawImageSize: "Unkomprimierte Bildgröße", formXObjects: "Formular-XObjects", fontDeclarations: "Schriftartdeklarationen" }
    },
    ToolCommon: {
      DropZone: { clickToSelect: "Hier klicken", orDragDrop: "oder per Drag & Drop ziehen", pdfOnly: "Nur PDF-Dateien" }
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
      understand: { title: "Analizar PDF", description: "Escanea y diagnostica tu PDF para extraer detalles estructurales invisibles, tamaños de imágenes, jerarquías de formularios y metadatos.", action: "Analizar Archivo", analyzing: "Analizando estructura...", ...baseSubpageKeys, reportTitle: "Informe de Análisis", analyzeAnother: "Analizar Otro Documento", encryptedTitle: "El documento está encriptado", encryptedDesc: "Detectamos un documento encriptado. El análisis estructural está deshabilitado porque el contenido no se puede leer.", basicInfo: "Información Básica", fileName: "Nombre del archivo", fileSize: "Tamaño del archivo", pages: "Páginas", page1Dimensions: "Dimensiones Página 1", metadata: "Metadatos", metaTitle: "Título", metaAuthor: "Autor", metaCreator: "Creador", metaProducer: "Productor", metaCreatedAt: "Creado en", internalMetrics: "Métricas de Estructura Interna", imageStreams: "Flujos de imagen", rawImageSize: "Tamaño de Imagen Original", formXObjects: "XObjects de Formulario", fontDeclarations: "Declaraciones de Fuentes" }
    },
    ToolCommon: {
      DropZone: { clickToSelect: "Haz clic para seleccionar", orDragDrop: "o arrastra y suelta aquí", pdfOnly: "Solo archivos PDF" }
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
      understand: { title: "Analyser le PDF", description: "Scannez et diagnostiquez votre PDF pour extraire les détails structurels invisibles, le poids des images, les hiérarchies de formulaires et les métadonnées.", action: "Analyser le fichier", analyzing: "Analyse de la structure...", ...baseSubpageKeys, reportTitle: "Rapport d'analyse", analyzeAnother: "Analyser un autre document", encryptedTitle: "Mise en garde : document chiffré", encryptedDesc: "Nous avons détecté un document chiffré. L'analyse structurelle est désactivée car le contenu ne peut pas être lu.", basicInfo: "Informations de base", fileName: "Nom du fichier", fileSize: "Taille du fichier", pages: "Pages", page1Dimensions: "Dimensions de la page 1", metadata: "Métadonnées", metaTitle: "Titre", metaAuthor: "Auteur", metaCreator: "Créateur", metaProducer: "Producteur", metaCreatedAt: "Créé le", internalMetrics: "Métriques de structure interne", imageStreams: "Flux d'images", rawImageSize: "Taille de l'image brute", formXObjects: "Objets de formulaire (Form XObjects)", fontDeclarations: "Déclarations de police" }
    },
    ToolCommon: {
      DropZone: { clickToSelect: "Cliquez pour sélectionner", orDragDrop: "ou glissez-déposez ici", pdfOnly: "Fichiers PDF uniquement" }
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
      understand: { title: "PDFを分析", description: "PDFをスキャンして診断し、目に見えない構造の細部、画像サイズ、フォームの階層、メタデータを抽出します。", action: "ファイルを分析", analyzing: "構造を分析しています...", ...baseSubpageKeys, reportTitle: "分析レポート", analyzeAnother: "別のドキュメントを分析", encryptedTitle: "ドキュメントは暗号化されています", encryptedDesc: "暗号化されたドキュメントが検出されました。内容が読み取れないため、構造分析は無効化されています。", basicInfo: "基本情報", fileName: "ファイル名", fileSize: "ファイルサイズ", pages: "ページ数", page1Dimensions: "ページ1の寸法", metadata: "メタデータ", metaTitle: "タイトル", metaAuthor: "作成者", metaCreator: "クリエイター", metaProducer: "プロデューサー", metaCreatedAt: "作成日時", internalMetrics: "内部構造メトリクス", imageStreams: "画像ストリーム", rawImageSize: "生の画像サイズ", formXObjects: "フォーム XObjects", fontDeclarations: "フォント宣言" }
    },
    ToolCommon: {
      DropZone: { clickToSelect: "クリックして選択", orDragDrop: "またはドラッグ＆ドロップ", pdfOnly: "PDFファイルのみ" }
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
      understand: { title: "PDF 분석", description: "PDF를 스캔하고 진단하여 눈에 보이지 않는 구조 세부 정보, 이미지 크기, 양식 계층 구조 및 메타데이터를 추출합니다.", action: "파일 분석", analyzing: "구조 분석 중...", ...baseSubpageKeys, reportTitle: "분석 보고서", analyzeAnother: "다른 문서 분석", encryptedTitle: "문서가 암호화됨", encryptedDesc: "암호화된 문서를 감지했습니다. 내용을 읽을 수 없으므로 구조 분석이 비활성화됩니다.", basicInfo: "기본 정보", fileName: "파일 이름", fileSize: "파일 크기", pages: "페이지 수", page1Dimensions: "페이지 1 크기", metadata: "메타데이터", metaTitle: "제목", metaAuthor: "작성자", metaCreator: "제작자", metaProducer: "프로듀서", metaCreatedAt: "작성일", internalMetrics: "내부 구조 메트릭", imageStreams: "이미지 스트림", rawImageSize: "원본 이미지 크기", formXObjects: "양식 XObjects", fontDeclarations: "글꼴 선언" }
    },
    ToolCommon: {
      DropZone: { clickToSelect: "클릭하여 선택", orDragDrop: "또는 여기에 파일 넣기", pdfOnly: "PDF 파일만 가능" }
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
      understand: { title: "Анализ PDF", description: "Сканирует и диагностирует ваш PDF для извлечения невидимых структурных деталей, размеров изображений, иерархии форм и метаданных.", action: "Анализировать файл", analyzing: "Анализ структуры...", ...baseSubpageKeys, reportTitle: "Отчет об анализе", analyzeAnother: "Анализировать другой документ", encryptedTitle: "Документ зашифрован", encryptedDesc: "Обнаружен зашифрованный документ. Структурный анализ отключен, поскольку содержимое не может быть прочитано.", basicInfo: "Основная информация", fileName: "Имя файла", fileSize: "Размер файла", pages: "Страницы", page1Dimensions: "Размеры страницы 1", metadata: "Метаданные", metaTitle: "Заголовок", metaAuthor: "Автор", metaCreator: "Создатель", metaProducer: "Продюсер", metaCreatedAt: "Создано", internalMetrics: "Метрики внутренней структуры", imageStreams: "Потоки изображений", rawImageSize: "Исходный размер изображения", formXObjects: "Формы XObjects", fontDeclarations: "Объявления шрифтов" }
    },
    ToolCommon: {
      DropZone: { clickToSelect: "Нажмите для выбора", orDragDrop: "или перетащите файлы", pdfOnly: "Только PDF файлы" }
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
      understand: { title: "分析 PDF", description: "掃描並診斷您的 PDF，提取不可見的結構細節、圖片體積、表單層級和中繼資料。", action: "分析檔案", analyzing: "正在分析結構...", ...baseSubpageKeys, reportTitle: "診斷報告", analyzeAnother: "分析另一份文件", encryptedTitle: "文件已加密", encryptedDesc: "檢測到加密文件。由於內容無法讀取，結構分析已被停用。", basicInfo: "基本資訊", fileName: "檔案名稱", fileSize: "檔案大小", pages: "總頁數", page1Dimensions: "第 1 頁尺寸", metadata: "中繼資料", metaTitle: "標題", metaAuthor: "作者", metaCreator: "建立者", metaProducer: "產生器", metaCreatedAt: "建立時間", internalMetrics: "內部結構指標", imageStreams: "圖片串流", rawImageSize: "原始圖片總大小", formXObjects: "表單巢狀 (Form XObjects)", fontDeclarations: "字型宣告" }
    },
    ToolCommon: {
      DropZone: { clickToSelect: "點擊選擇", orDragDrop: "或拖曳檔案至此", pdfOnly: "僅限 PDF 檔案" }
    }
  }
};

for (const [locale, tx] of Object.entries(translations)) {
  const filePath = path.join(dir, `${locale}.json`);
  if (!fs.existsSync(filePath)) continue;
  
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  
  if (!data.Tools) data.Tools = {};
  if (!data.ToolsCatalog) data.ToolsCatalog = {};
  if (!data.ToolsCatalog.extractImages) data.ToolsCatalog.extractImages = {};
  if (!data.ToolsCatalog.understandPdf) data.ToolsCatalog.understandPdf = {};
  if (!data.ToolPages) data.ToolPages = {};
  if (!data.ToolPages.extractImages) data.ToolPages.extractImages = {};
  if (!data.ToolPages.understand) data.ToolPages.understand = {};
  if (!data.ToolCommon) data.ToolCommon = {};
  if (!data.ToolCommon.DropZone) data.ToolCommon.DropZone = {};

  Object.assign(data.Tools, tx.Tools);
  Object.assign(data.ToolsCatalog.extractImages, tx.ToolsCatalog.extractImages);
  Object.assign(data.ToolsCatalog.understandPdf, tx.ToolsCatalog.understandPdf);
  Object.assign(data.ToolPages.extractImages, tx.ToolPages.extractImages);
  Object.assign(data.ToolPages.understand, tx.ToolPages.understand);
  Object.assign(data.ToolCommon.DropZone, tx.ToolCommon.DropZone);

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n');
  console.log(`Successfully merged generic translations into ${locale}.json`);
}

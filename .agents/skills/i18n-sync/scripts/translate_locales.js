const fs = require('fs');
const path = require('path');
const dir = '/Volumes/ORICO/ws/prj/systembug/ilovepdf/apps/web/messages';

const baseKeys = {
  reportTitle: "Analysis Report", analyzeAnother: "Analyze Another Document", encryptedTitle: "Document is Encrypted", encryptedDesc: "We detected an encrypted document. Structural analysis is disabled since contents cannot be read.", basicInfo: "Basic Information", fileName: "File Name", fileSize: "File Size", pages: "Pages", page1Dimensions: "Page 1 Dimensions", metadata: "Metadata", metaTitle: "Title", metaAuthor: "Author", metaCreator: "Creator", metaProducer: "Producer", metaCreatedAt: "Created At", internalMetrics: "Internal Structure Metrics", imageStreams: "Image Streams", rawImageSize: "Raw Image Size", formXObjects: "Form XObjects", fontDeclarations: "Font Declarations"
};

const localizations = {
  'en-US': baseKeys,
  'en-GB': baseKeys,
  'en-CA': baseKeys,
  'zh-CN': {
    reportTitle: "诊断报告", analyzeAnother: "分析另一份文档", encryptedTitle: "文档已加密", encryptedDesc: "检测到加密文档。由于内容不可读，结构分析已被禁用。", basicInfo: "基本信息", fileName: "文件名", fileSize: "文件大小", pages: "总页数", page1Dimensions: "第 1 页尺寸", metadata: "元数据", metaTitle: "标题", metaAuthor: "作者", metaCreator: "创建者", metaProducer: "生成器", metaCreatedAt: "创建时间", internalMetrics: "内部结构指标", imageStreams: "图像流", rawImageSize: "原始图像总大小", formXObjects: "表单嵌套 (Form XObjects)", fontDeclarations: "字体声明"
  },
  de: {
    reportTitle: "Analysebericht", analyzeAnother: "Anderes Dokument analysieren", encryptedTitle: "Dokument ist verschlüsselt", encryptedDesc: "Wir haben ein verschlüsseltes Dokument erkannt. Die Strukturanalyse ist deaktiviert, da der Inhalt nicht gelesen werden kann.", basicInfo: "Basisinformationen", fileName: "Dateiname", fileSize: "Dateigröße", pages: "Seiten", page1Dimensions: "Abmessungen Seite 1", metadata: "Metadaten", metaTitle: "Titel", metaAuthor: "Autor", metaCreator: "Ersteller", metaProducer: "Produzent", metaCreatedAt: "Erstellt am", internalMetrics: "Interne Strukturmetriken", imageStreams: "Bild-Streams", rawImageSize: "Unkomprimierte Bildgröße", formXObjects: "Formular-XObjects", fontDeclarations: "Schriftartdeklarationen"
  },
  es: {
    reportTitle: "Informe de Análisis", analyzeAnother: "Analizar Otro Documento", encryptedTitle: "El documento está encriptado", encryptedDesc: "Detectamos un documento encriptado. El análisis estructural está deshabilitado porque el contenido no se puede leer.", basicInfo: "Información Básica", fileName: "Nombre del archivo", fileSize: "Tamaño del archivo", pages: "Páginas", page1Dimensions: "Dimensiones Página 1", metadata: "Metadatos", metaTitle: "Título", metaAuthor: "Autor", metaCreator: "Creador", metaProducer: "Productor", metaCreatedAt: "Creado en", internalMetrics: "Métricas de Estructura Interna", imageStreams: "Flujos de imagen", rawImageSize: "Tamaño de Imagen Original", formXObjects: "XObjects de Formulario", fontDeclarations: "Declaraciones de Fuentes"
  },
  fr: {
    reportTitle: "Rapport d'analyse", analyzeAnother: "Analyser un autre document", encryptedTitle: "Mise en garde : document chiffré", encryptedDesc: "Nous avons détecté un document chiffré. L'analyse structurelle est désactivée car le contenu ne peut pas être lu.", basicInfo: "Informations de base", fileName: "Nom du fichier", fileSize: "Taille du fichier", pages: "Pages", page1Dimensions: "Dimensions de la page 1", metadata: "Métadonnées", metaTitle: "Titre", metaAuthor: "Auteur", metaCreator: "Créateur", metaProducer: "Producteur", metaCreatedAt: "Créé le", internalMetrics: "Métriques de structure interne", imageStreams: "Flux d'images", rawImageSize: "Taille de l'image brute", formXObjects: "Objets de formulaire (Form XObjects)", fontDeclarations: "Déclarations de police"
  },
  ja: {
    reportTitle: "分析レポート", analyzeAnother: "別のドキュメントを分析", encryptedTitle: "ドキュメントは暗号化されています", encryptedDesc: "暗号化されたドキュメントが検出されました。内容が読み取れないため、構造分析は無効化されています。", basicInfo: "基本情報", fileName: "ファイル名", fileSize: "ファイルサイズ", pages: "ページ数", page1Dimensions: "ページ1の寸法", metadata: "メタデータ", metaTitle: "タイトル", metaAuthor: "作成者", metaCreator: "クリエイター", metaProducer: "プロデューサー", metaCreatedAt: "作成日時", internalMetrics: "内部構造メトリクス", imageStreams: "画像ストリーム", rawImageSize: "生の画像サイズ", formXObjects: "フォーム XObjects", fontDeclarations: "フォント宣言"
  },
  ko: {
    reportTitle: "분석 보고서", analyzeAnother: "다른 문서 분석", encryptedTitle: "문서가 암호화됨", encryptedDesc: "암호화된 문서를 감지했습니다. 내용을 읽을 수 없으므로 구조 분석이 비활성화됩니다.", basicInfo: "기본 정보", fileName: "파일 이름", fileSize: "파일 크기", pages: "페이지 수", page1Dimensions: "페이지 1 크기", metadata: "메타데이터", metaTitle: "제목", 메타Author: "작성자", metaCreator: "제작자", metaProducer: "프로듀서", metaCreatedAt: "작성일", internalMetrics: "내부 구조 메트릭", imageStreams: "이미지 스트림", rawImageSize: "원본 이미지 크기", formXObjects: "양식 XObjects", fontDeclarations: "글꼴 선언"
  },
  ru: {
    reportTitle: "Отчет об анализе", analyzeAnother: "Анализировать другой документ", encryptedTitle: "Документ зашифрован", encryptedDesc: "Обнаружен зашифрованный документ. Структурный анализ отключен, поскольку содержимое не может быть прочитано.", basicInfo: "Основная информация", fileName: "Имя файла", fileSize: "Размер файла", pages: "Страницы", page1Dimensions: "Размеры страницы 1", metadata: "Метаданные", metaTitle: "Заголовок", metaAuthor: "Автор", metaCreator: "Создатель", metaProducer: "Продюсер", metaCreatedAt: "Создано", internalMetrics: "Метрики внутренней структуры", imageStreams: "Потоки изображений", rawImageSize: "Исходный размер изображения", formXObjects: "Формы XObjects", fontDeclarations: "Объявления шрифтов"
  },
  'zh-TW': {
    reportTitle: "診斷報告", analyzeAnother: "分析另一份文件", encryptedTitle: "文件已加密", encryptedDesc: "檢測到加密文件。由於內容無法讀取，結構分析已被停用。", basicInfo: "基本資訊", fileName: "檔案名稱", fileSize: "檔案大小", pages: "總頁數", page1Dimensions: "第 1 頁尺寸", metadata: "中繼資料", metaTitle: "標題", metaAuthor: "作者", metaCreator: "建立者", metaProducer: "產生器", metaCreatedAt: "建立時間", internalMetrics: "內部結構指標", imageStreams: "圖片串流", rawImageSize: "原始圖片總大小", formXObjects: "表單巢狀 (Form XObjects)", fontDeclarations: "字型宣告"
  }
};

for (const [locale, mapping] of Object.entries(localizations)) {
  const filePath = path.join(dir, `${locale}.json`);
  if (!fs.existsSync(filePath)) continue;
  
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  
  if (!data.ToolPages) data.ToolPages = {};
  if (!data.ToolPages.understand) data.ToolPages.understand = {};
  
  Object.assign(data.ToolPages.understand, mapping);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n');
  console.log(`Deep translated internal UI for ${locale}`);
}

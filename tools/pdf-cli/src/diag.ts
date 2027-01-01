#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { PDFDocument, PDFName, PDFDict, PDFStream, PDFRawStream } from 'pdf-lib';

async function analyze(filePath: string) {
    if (!fs.existsSync(filePath)) {
        console.error(`[ERROR] File not found: ${filePath}`);
        process.exit(1);
    }
    
    console.log(`\n=== PDF Diagnostic Report ===`);
    console.log(`File: ${path.basename(filePath)}`);
    
    const stats = fs.statSync(filePath);
    const sizeMb = (stats.size / 1024 / 1024).toFixed(2);
    console.log(`Size: ${sizeMb} MB (${stats.size.toLocaleString()} bytes)`);

    const bytes = fs.readFileSync(filePath);
    let doc: PDFDocument;
    
    try {
        doc = await PDFDocument.load(bytes, { updateMetadata: false });
    } catch (e: any) {
        console.error(`\n[ERROR] Failed to load PDF: ${e.message}`);
        if (e.message.includes('encrypted')) {
             console.log(`Note: Document is encrypted and requires a password.`);
        }
        process.exit(1);
    }

    console.log(`\n--- Basic Info ---`);
    console.log(`Pages: ${doc.getPageCount()}`);
    console.log(`Title: ${doc.getTitle() || "N/A"}`);
    console.log(`Author: ${doc.getAuthor() || "N/A"}`);
    console.log(`Creator: ${doc.getCreator() || "N/A"}`);
    console.log(`Producer: ${doc.getProducer() || "N/A"}`);
    console.log(`Creation Date: ${doc.getCreationDate()?.toLocaleString() || "N/A"}`);
    console.log(`Mod Date: ${doc.getModificationDate()?.toLocaleString() || "N/A"}`);
    
    if (doc.getPageCount() > 0) {
        const page = doc.getPage(0);
        const { width, height } = page.getSize();
        console.log(`Page 1 Size: ${Math.round(width)}x${Math.round(height)} pt`);
    }

    let imageCount = 0;
    let formCount = 0;
    let fontCount = 0;
    let totalImageSize = 0;
    
    const objects = doc.context.enumerateIndirectObjects();
    for (const [_, obj] of objects) {
        let dict: PDFDict | undefined;
        
        if (obj instanceof PDFDict) {
            dict = obj;
        } else if (obj instanceof PDFStream || obj instanceof PDFRawStream) {
            dict = (obj as unknown as { dict: PDFDict }).dict;
        }

        if (dict) {
            const type = dict.get(PDFName.of('Type'));
            const subtype = dict.get(PDFName.of('Subtype'));

            if (type === PDFName.of('Font')) {
                fontCount++;
            }

            if (subtype === PDFName.of('Image')) {
                imageCount++;
                if (obj instanceof PDFRawStream) {
                    totalImageSize += obj.contents.length;
                }
            } else if (subtype === PDFName.of('Form')) {
                formCount++;
            }
        }
    }

    console.log(`\n--- Internal Objects ---`);
    console.log(`Fonts: ${fontCount}`);
    console.log(`Form XObjects: ${formCount}`);
    console.log(`Image XObjects: ${imageCount}`);
    
    if (imageCount > 0) {
        console.log(`Est. Raw Image Streams Size: ${(totalImageSize / 1024 / 1024).toFixed(2)} MB`);
    }
    
    console.log(`\n=============================\n`);
}

const args = process.argv.slice(2);
if (args.length === 0) {
    console.log("Usage: gopdf-pdf diag <path/to/file.pdf>");
    process.exit(0);
}

analyze(args[0]);

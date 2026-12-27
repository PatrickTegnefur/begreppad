/* Gör en bildfil till en liten bild som går att spara på ett kort.
   BILDER.las(fil)     ger bilden som text (data:image/...), eller null om filen inte är en bild som webbläsaren kan läsa
   BILDER.ur(data)     hittar en bildfil i något som klistras in eller släpps
   Bilden ritas om i mindre storlek. Då försvinner också dolda uppgifter i foton, till exempel platsen där de togs. */
const BILDER = (() => {
  const STORST = 900;   // punkter på längsta sidan, det räcker för tavlan
  async function las(fil) {
    let b; try { b = await createImageBitmap(fil); } catch (e) { return null; }
    const skala = Math.min(1, STORST / Math.max(b.width, b.height)), c = document.createElement('canvas'), r = c.getContext('2d');
    c.width = Math.max(1, Math.round(b.width * skala)); c.height = Math.max(1, Math.round(b.height * skala));
    r.fillStyle = '#fff'; r.fillRect(0, 0, c.width, c.height);   // genomskinliga bilder får vit botten
    r.imageSmoothingQuality = 'high'; r.drawImage(b, 0, 0, c.width, c.height); b.close();
    const webp = c.toDataURL('image/webp', .85);
    return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', .85);   // Safari kan inte göra webp
  }
  const ur = data => [...(data ? data.files : [])].find(f => f.type.startsWith('image/'));
  return { las, ur };
})();

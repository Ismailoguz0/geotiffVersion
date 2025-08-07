// Harita başlat - başlangıç konumu Türkiye
    const map = L.map('map').setView([40.09915,33.45236],18);
    // Yüksek çözünürlüklü base map
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 20,
      attribution: 'Esri, Maxar, GeoEye, Earthstar Geographics, CNES/Airbus DS'
    }).addTo(map);


    

    // Mevcut sınır katmanı referansı
    let currentBoundsLayer = null;
    let currentImageOverlay = null;
    let manualSelectionMode =false;
    let clickedPoints = [];
    let currentBounds =null;
    let tempMarkers = [];
    let georaster = null;

    const debugLog = (msg, type='info') => {
      const div = document.createElement('div');
      div.className = `log ${type}`;
      div.innerHTML = `<strong>[${new Date().toLocaleTimeString()}]</strong> ${msg}`;
      const logsContainer = document.getElementById('logs');
      logsContainer.appendChild(div);
      logsContainer.scrollTop = logsContainer.scrollHeight;
      console.log(`[${type.toUpperCase()}] ${msg}`);
    };
    // Manuel seçim modunu aktif/pasif et
        function toggleManualMode() {
            manualSelectionMode = !manualSelectionMode;
            const toggleBtn = document.getElementById('toggleModeBtn');
            const clearSelectionBtn = document.getElementById('clearSelectionBtn');
            const clickInstructions = document.getElementById('clickInstructions');
            
            if (manualSelectionMode) {
                toggleBtn.textContent = 'Görünür Alan Moduna Geç';
                toggleBtn.classList.add('active');
                clearSelectionBtn.style.display = 'block';
                clickInstructions.style.display = 'block';
                map.getContainer().style.cursor = 'crosshair';
                debugLog('Manuel alan seçimi aktif - Haritaya tıklayarak alan seçin', 'info');
            } else {
                toggleBtn.textContent = 'Manuel Alan Seçimi Aktif Et';
                toggleBtn.classList.remove('active');
                clearSelectionBtn.style.display = 'none';
                clickInstructions.style.display = 'none';
                map.getContainer().style.cursor = '';
                clearSelection();
                getCurrentBounds(); // Görünür alanı güncelle
                debugLog('Görünür alan modu aktif', 'info');
            }
        }
            //Seçimi temizle
                function clearSelection() {
            // Tıklanan noktaları temizle
            clickedPoints = [];
            
            // Geçici markerları kaldır
            tempMarkers.forEach(marker => map.removeLayer(marker));
            tempMarkers = [];
            
            // Bounds bilgisini güncelle
            if (manualSelectionMode) {
                document.getElementById('boundsInfo').innerHTML = `
                    <strong>Manuel Alan Seçimi:</strong><br>
                    Tıklanan nokta sayısı: 0
                `;
            }
        }



        // ESC tuşu ile iptal
        function onKeyDown(e) {
            if (e.key === 'Escape' && manualSelectionMode) {
                clearSelection();
                debugLog('Seçim iptal edildi', 'warning');
            }
        }

    // Ekran sınırlarını al ve göster
    function getCurrentBounds() {
      const bounds = map.getBounds();
      const bbox = [
        bounds.getWest(),  // minLng
        bounds.getSouth(), // minLat  
        bounds.getEast(),  // maxLng
        bounds.getNorth()  // maxLat
      ];

      // Sınır bilgisini güncelle
      document.getElementById('boundsInfo').innerHTML = `
        <strong>Mevcut Görünür Alan:</strong><br>
        SW: ${bounds.getSouth().toFixed(4)}, ${bounds.getWest().toFixed(4)}<br>
        NE: ${bounds.getNorth().toFixed(4)}, ${bounds.getEast().toFixed(4)}
      `;

      

      // Mevcut sınırları haritada göster
      if (currentBoundsLayer) {
        map.removeLayer(currentBoundsLayer);
      }

      currentBoundsLayer = L.rectangle([
        [bounds.getSouth(), bounds.getWest()],
        [bounds.getNorth(), bounds.getEast()]
      ], {
        color: '#ff0000',
        weight: 2,
        fillOpacity: 0.1,
        dashArray: '5, 5'
      }).addTo(map);

      debugLog(`Ekran sınırları güncellendi: [${bbox.map(b => b.toFixed(4)).join(', ')}]`, 'info');
      
      return bbox;
    }
  

    // Harita hareket ettiğinde sınırları güncelle
    map.on('moveend', getCurrentBounds);
    map.on('zoomend', getCurrentBounds);
     // Harita tıklama olayı
        function onMapClick(e) {
            if (!manualSelectionMode) return;
            
            const { lat, lng } = e.latlng;
            clickedPoints.push([lat, lng]);
            
            // Marker ekle
            const marker = L.circleMarker([lat, lng], {
                color: '#ff0000',
                fillColor: '#ff0000',
                fillOpacity: 0.8,
                radius: 8
            }).addTo(map);
            
            tempMarkers.push(marker);
            
            debugLog(`Nokta ${clickedPoints.length}: ${lat.toFixed(4)}, ${lng.toFixed(4)}`, 'info');
            
            if (clickedPoints.length === 1) {
                document.getElementById('boundsInfo').innerHTML = `
                    <strong>Manuel Alan Seçimi:</strong><br>
                    1. Nokta: ${lat.toFixed(4)}, ${lng.toFixed(4)}<br>
                    İkinci köşeyi seçin...
                `;
            } else if (clickedPoints.length === 2) {
                // İki nokta seçildi, dikdörtgen oluştur
                const point1 = clickedPoints[0];
                const point2 = clickedPoints[1];
                
                // Min/Max koordinatları hesapla
                const minLat = Math.min(point1[0], point2[0]);
                const maxLat = Math.max(point1[0], point2[0]);
                const minLng = Math.min(point1[1], point2[1]);
                const maxLng = Math.max(point1[1], point2[1]);
                
                // Bounds oluştur
                currentBounds = [[minLat, minLng], [maxLat, maxLng]];
                
                // Mevcut bounds katmanını kaldır
                if (currentBoundsLayer) {
                    map.removeLayer(currentBoundsLayer);
                }
                
                // Yeni bounds katmanı ekle
                currentBoundsLayer = L.rectangle(currentBounds, {
                    color: '#00ff00',
                    weight: 3,
                    fillOpacity: 0.1,
                    dashArray: '5, 5'
                }).addTo(map);
                
                // Bilgileri güncelle
                document.getElementById('boundsInfo').innerHTML = `
                    <strong>Seçilen Alan:</strong><br>
                    SW: ${minLat.toFixed(4)}, ${minLng.toFixed(4)}<br>
                    NE: ${maxLat.toFixed(4)}, ${maxLng.toFixed(4)}
                `;
                
                debugLog(`Alan seçildi: [${minLng.toFixed(4)}, ${minLat.toFixed(4)}, ${maxLng.toFixed(4)}, ${maxLat.toFixed(4)}]`, 'success');
                
                // Markerları temizle (dikdörtgen zaten gösteriyor)
                tempMarkers.forEach(marker => map.removeLayer(marker));
                tempMarkers = [];
                
                // Tıklanan noktaları sıfırla
                clickedPoints = [];
            }
        }

                // Bbox'u hesapla (hem manuel hem görünür alan için)
        function getBboxFromBounds() {
            if (!currentBounds) {
                throw new Error('Sınır bilgisi bulunamadı');
            }
            
            return [
                currentBounds[0][1], // minLng (SW lng)
                currentBounds[0][0], // minLat (SW lat)
                currentBounds[1][1], // maxLng (NE lng)
                currentBounds[1][0]  // maxLat (NE lat)
            ];
        }


    // Başlangıç sınırlarını ayarla
    setTimeout(getCurrentBounds, 100);

    async function getToken() {
      try {
        debugLog('Access token alınıyor...', 'info');
        
        const params = new URLSearchParams();
        params.append("grant_type", "password");
        params.append("client_id", "cdse-public");
        params.append("username", "ismailoguzcakirgoz0@gmail.com");
        params.append("password", "05455147920.iO");

        const res = await fetch("https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token", {
          method: 'POST', 
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, 
          body: params
        });

        if (!res.ok) {
          throw new Error(`Token isteği başarısız: ${res.status}`);
        }

        const json = await res.json();
        if (!json.access_token) {
          throw new Error('Access token alınamadı');
        }

        debugLog('Access token başarıyla alındı', 'success');
        return json.access_token;
        
      } catch (error) {
        debugLog(`Token alma hatası: ${error.message}`, 'error');
        throw error;
      }
    }

            // Evalscript fonksiyonları
       function getEvalscript(type) {
  if (type === 'ndvi') {
    return `//VERSION=3
function setup() {
   return {
      input: ["B04", "B08", "dataMask"],
      output: { bands: 4 }
   };
}

const ramp = [
   [-0.5, 0x0c0c0c],
   [-0.2, 0xbfbfbf],
   [-0.1, 0xdbdbdb],
   [0, 0xeaeaea],
   [0.025, 0xfff9cc],
   [0.05, 0xede8b5],
   [0.075, 0xddd89b],
   [0.1, 0xccc682],
   [0.125, 0xbcb76b],
   [0.15, 0xafc160],
   [0.175, 0xa3cc59],
   [0.2, 0x91bf51],
   [0.25, 0x7fb247],
   [0.3, 0x70a33f],
   [0.35, 0x609635],
   [0.4, 0x4f892d],
   [0.45, 0x3f7c23],
   [0.5, 0x306d1c],
   [0.55, 0x216011],
   [0.6, 0x0f540a],
   [1, 0x004400],
];

const visualizer = new ColorRampVisualizer(ramp);

function evaluatePixel(samples) {
   let ndvi = index(samples.B08, samples.B04);
   let imgVals = visualizer.process(ndvi);
   return imgVals.concat(samples.dataMask)
}`;
  }else if(type==='ndwı'){
    return `//VERSION=3
//ndwi
const ramp = [
    [-0.8, 0x008000],
    [0, 0xFFFFFF],
    [0.8, 0x0000CC]
];

let viz = new ColorRampVisualizer(ramp);

function setup() {
    return {
        input: ["B03", "B04", "B08", "dataMask"],
        output: [
            { id: "default", bands: 4 },
            { id: "index", bands: 1, sampleType: "FLOAT32" },
            { id: "eobrowserStats", bands: 2, sampleType: 'FLOAT32' },
            { id: "dataMask", bands: 1 }
        ]
    };
}

function evaluatePixel(samples) {
    let val = index(samples.B03, samples.B08);
    // The library for tiffs works well only if there is only one channel returned.
    // So we encode the "no data" as NaN here and ignore NaNs on frontend.
    const indexVal = samples.dataMask === 1 ? val : NaN;
    let imgVals = viz.process(val);

    return {
        default: imgVals.concat(samples.dataMask),
        index: [indexVal],
        eobrowserStats: [val, isCloud(samples) ? 1 : 0],
        dataMask: [samples.dataMask]
    };
}

function isCloud(samples) {
    const NGDR = index(samples.B03, samples.B04);
    const bRatio = (samples.B03 - 0.175) / (0.39 - 0.175);
    return bRatio > 1 || (bRatio > 0 && NGDR > 0);
}`
  }
  
  else if (type === 'moisture') {
    return `//VERSION=3
const moistureRamps = [
    [-0.8, 0x800000],
    [-0.24, 0xff0000],
    [-0.032, 0xffff00],
    [0.032, 0x00ffff],
    [0.24, 0x0000ff],
    [0.8, 0x000080]
];

const viz = new ColorRampVisualizer(moistureRamps);

function setup() {
    return {
        input: ["B03", "B04", "B8A", "B11", "dataMask"],
        output: [
            { id: "default", bands: 4 },
            { id: "index", bands: 1, sampleType: "FLOAT32" },
            { id: "eobrowserStats", bands: 2, sampleType: 'FLOAT32' },
            { id: "dataMask", bands: 1 }
        ]
    };
}

function evaluatePixel(samples) {
    let val = index(samples.B8A, samples.B11);
    // The library for tiffs works well only if there is only one channel returned.
    // So we encode the "no data" as NaN here and ignore NaNs on frontend.
    const indexVal = samples.dataMask === 1 ? val : NaN;
    let imgVals = viz.process(val);

    return {
        default: imgVals.concat(samples.dataMask),
        index: [indexVal],
        eobrowserStats: [val, isCloud(samples) ? 1 : 0],
        dataMask: [samples.dataMask]
    };
}

function isCloud(samples) {
    const NGDR = index(samples.B03, samples.B04);
    const bRatio = (samples.B03 - 0.175) / (0.39 - 0.175);
    return bRatio > 1 || (bRatio > 0 && NGDR > 0);
}`;
  }else if (type ==='toneMappedTruecolor'){
    return `return [Math.cbrt(0.6*B04),
       Math.cbrt(0.6*B03),
        Math.cbrt(0.6*B02)]	;`
  }
   else if (type === 'truecolor') {
    return `//VERSION=3

function setup() {
  return {
    input: ["B04", "B03", "B02", "dataMask"],
    output: { bands: 4 }
  };
}

// Contrast enhance / highlight compress


const maxR = 3.0; // max reflectance

const midR = 0.13;
const sat = 1.2;
const gamma = 1.8;

function evaluatePixel(smp) {
  const rgbLin = satEnh(sAdj(smp.B04), sAdj(smp.B03), sAdj(smp.B02));
  return [sRGB(rgbLin[0]), sRGB(rgbLin[1]), sRGB(rgbLin[2]), smp.dataMask];
}

function sAdj(a) {
  return adjGamma(adj(a, midR, 1, maxR));
}

const gOff = 0.01;
const gOffPow = Math.pow(gOff, gamma);
const gOffRange = Math.pow(1 + gOff, gamma) - gOffPow;

function adjGamma(b) {
  return (Math.pow((b + gOff), gamma) - gOffPow) / gOffRange;
}

// Saturation enhancement

function satEnh(r, g, b) {
  const avgS = (r + g + b) / 3.0 * (1 - sat);
  return [clip(avgS + r * sat), clip(avgS + g * sat), clip(avgS + b * sat)];
}

function clip(s) {
  return s < 0 ? 0 : s > 1 ? 1 : s;
}

//contrast enhancement with highlight compression

function adj(a, tx, ty, maxC) {
  var ar = clip(a / maxC, 0, 1);
  return ar * (ar * (tx / maxC + ty - 1) - ty) / (ar * (2 * tx / maxC - 1) - tx / maxC);
}

const sRGB = (c) => c <= 0.0031308 ? (12.92 * c) : (1.055 * Math.pow(c, 0.41666666666) - 0.055);  `;
  } else if (type === 'falsecolor') {
    return `let gain = 2.5;
return [B08, B04, B03].map(a => gain * a);`;
  } else if (type === 'nir') {
    return `//VERSION=3
function setup() {
  return {
    input: ["B08", "dataMask"],
    output: { bands: 4, sampleType: "UINT8" }
  };
}

function evaluatePixel(s) {
  let nir = Math.min(255, s.B08 * 255 * 2.5);
  return [nir, nir, nir, s.dataMask * 255];
}`;
  }
}

    async function loadData() {
      const loadBtn = document.getElementById('loadBtn');
      loadBtn.disabled = true;
      loadBtn.textContent = 'Yükleniyor...';
      
      try {
        const type = document.getElementById('productSelect').value;
        const cloudCoverage = document.getElementById('cloudCoverage').value;
        const selectedDate = document.getElementById('selectedDate').value;
        debugLog(`${type.toUpperCase()+cloudCoverage} görüntüsü yükleniyor...`, 'info');
        
        // Mevcut veri katmanını kaldır
        if (currentImageOverlay) {
          map.removeLayer(currentImageOverlay);
          debugLog('Önceki veri katmanı kaldırıldı', 'info');
        }

        // Mevcut ekran sınırlarını al
                let bbox;
                if (manualSelectionMode) {
                    if (!currentBounds) {
                        throw new Error('Lütfen önce bir alan seçin (iki köşeye tıklayın)');
                    }
                    bbox = getBboxFromBounds();
                    debugLog('Manuel seçilen alan kullanılıyor', 'info');
                } else {
                    bbox = getCurrentBounds();
                    debugLog('Görünür alan kullanılıyor', 'info');
                }
        
        const token = await getToken();
        console.log(token);

        // Alan büyüklüğüne göre çözünürlük ayarla
        const lngDiff = bbox[2] - bbox[0];
        const latDiff = bbox[3] - bbox[1];
        const avgDiff = (lngDiff + latDiff) / 2;
        
        let width, height;
        if (avgDiff < 0.01) { // Küçük alan
          width = 1024; height = 1024;
        } else if (avgDiff < 0.1) { // Orta alan
          width = 768; height = 768;
        } else { // Büyük alan
          width = 512; height = 512;
        }

    

        debugLog(`Alan büyüklüğü: ${avgDiff.toFixed(4)} - Çözünürlük: ${width}x${height}`, 'info');


        const startOfDay = `${selectedDate}T00:00:00Z`;
        const endOfDay = `${selectedDate}T23:59:59Z`;

        const body = {
          input: {
            bounds: { bbox },
            data: [{ 
              type: "sentinel-2-l2a", 
              dataFilter: { 
                timeRange: { 
                  from: startOfDay, 
                  to: endOfDay 
                }, 
                maxCloudCoverage: parseInt(cloudCoverage)
              }
            }]
          },
          output: { 
            width: width, 
            height: height, 
            responses: [{ 
              identifier: "default", 
              format: { type: "image/tiff", quality: 95 } 
            }] 
          },
          evalscript: getEvalscript(type)
        };

        debugLog('Sentinel Hub API\'ye istek gönderiliyor...', 'info');

        const res = await fetch("https://sh.dataspace.copernicus.eu/api/v1/process", {
          method: 'POST', 
          headers: { 
            'Content-Type': 'application/json', 
            'Authorization': `Bearer ${token}` 
          }, 
          body: JSON.stringify(body)
        });

        debugLog(`API Yanıt: ${res.status} - ${res.statusText}`, res.ok ? 'success' : 'error');

        if (!res.ok) {
          const errorText = await res.text();
          throw new Error(`API hatası: ${res.status} - ${errorText}`);
        }

        const arrayBuffer = await res.arrayBuffer();
        debugLog(`Veri alındı: ${arrayBuffer.byteLength} bytes`, 'success');

        if (arrayBuffer.byteLength === 0) {
          throw new Error('Boş veri - belirtilen alan için uygun görüntü bulunamadı');
        }

        debugLog('GeoTIFF işleniyor...', 'info');
        georaster = await parseGeoraster(arrayBuffer);
        debugLog(`GeoRaster: ${georaster.width}x${georaster.height}`, 'success');

        currentImageOverlay = new GeoRasterLayer({ 
          georaster, 
          opacity: 0.55, 
          resolution: 512 
        });
        
        currentImageOverlay.addTo(map);
        debugLog(`${type.toUpperCase()} görüntüsü başarıyla yüklendi!`, 'success');

        // Sınır katmanını öne getir
        if (currentBoundsLayer) {
          currentBoundsLayer.bringToFront();
        }

      } catch (error) {
        debugLog(`Hata: ${error.message}`, 'error');
      } finally {
        loadBtn.disabled = false;
        loadBtn.textContent = 'Görünür Alan İçin Veri Yükle';
      }
    }
            // Overlay'leri temizle
        function clearOverlays() {
            if (currentImageOverlay) {
                map.removeLayer(currentImageOverlay);
                currentDataOverlay = null;
                debugLog('Tüm overlay\'ler temizlendi', 'info');
            }
        }
        
        // Opaklık kontrolü
        function updateOpacity() {
            const opacityValue = document.getElementById('opacitySlider').value;
            document.getElementById('opacityValue').textContent = opacityValue + '%';
            
            if (currentImageOverlay) {
                currentImageOverlay.setOpacity(opacityValue / 100);
            }
        }

    map.on('click', onMapClick);
    document.addEventListener('keydown', onKeyDown);

    document.getElementById('loadBtn').addEventListener('click', loadData);
    document.getElementById('clearSelectionBtn').addEventListener('click', clearSelection);
    document.getElementById('toggleModeBtn').addEventListener('click', toggleManualMode);
    document.getElementById('clearBtn').addEventListener('click', clearOverlays);
    document.getElementById('opacitySlider').addEventListener('input', updateOpacity);
    debugLog('Harita hazır! Istediğiniz alana yakınlaştırıp "Görünür Alan İçin Veri Yükle" butonuna tıklayın.', 'success');


    map.on("mousemove", function (e) {


    if(!currentImageOverlay){
        console.log("Herhangi bir veri yok");
    }
    else{
        const lat = e.latlng.lat;
    const lng = e.latlng.lng;
    const type = document.getElementById('productSelect').value;
    const xPixel = Math.floor((lng - georaster.xmin) / georaster.pixelWidth);
    const yPixel = Math.floor((georaster.ymax - lat) / georaster.pixelHeight);

    if(type === 'ndvi'){
      const red = georaster.values[0][yPixel][xPixel];
      const nir = georaster.values[1][yPixel][xPixel];
      const ndvi =(nir -red)/(nir +red);
      console.log(`NDVI değeri: ${ndvi}`);
    }
    else if(type === 'ndwi'){
      const green = georaster.values[0][yPixel][xPixel];
      const nir = georaster.values[1][yPixel][xPixel];
      const ndwi =(green -nir)/(green +nir);
      console.log(`NDWI değeri: ${ndwi}`);
    }
    else if(type === 'moisture'){
      const nir  = georaster.values[0][yPixel][xPixel];
      const swir = georaster.values[1][yPixel][xPixel];
      const ndbi =(nir-swir)/(swir +nir);
      console.log(`NDBI değeri: ${ndbi}`);
    }
    //true color false color bi anlam ifade etmiyor
    else if (type === 'falsecolor'){
      const blue = georaster.values[0][yPixel][xPixel];
      const green = georaster.values[1][yPixel][xPixel];
      const red = georaster.values[2][yPixel][xPixel];
      console.log(`RGB değeri: (${red}, ${green}, ${blue})`);
    }
    else if (type === 'truecolor'){
      const red = georaster.values[0][yPixel][xPixel];
      const green = georaster.values[1][yPixel][xPixel];
      const blue = georaster.values[2][yPixel][xPixel];
      console.log(`RGB değeri: (${red}, ${green}, ${blue})`);
    }
    else if (type ==='nir'){
        const nir = georaster.values[0][yPixel][xPixel];
        console.log(`NIR değeri: ${nir}`);
    }

    }

});

    //burada sadece geotiff üzerinden çalışacağız performans karşılaştırmasını yapacağız

export function createEscuelaBorges(THREE) {
      const root = new THREE.Group();
      root.name = 'EscuelaIntegralJorgeLuisBorges';

      const emissiveWindows = [];
      const buildingLights = [];
      const animatedFlags = [];

      // --- Helpers de texturas procedurales ---
      function makeCanvasTex(drawFn, w = 256, h = 256) {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        drawFn(c.getContext('2d'), w, h);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      }

      function makeBrickTex(base = '#9e4736', mortar = '#d6ccc2') {
        const tex = makeCanvasTex((ctx, w, h) => {
          ctx.fillStyle = mortar;
          ctx.fillRect(0, 0, w, h);
          const rows = 12, cols = 6;
          const rw = w / cols, rh = h / rows;
          for (let r = 0; r < rows; r++) {
            const off = (r % 2) * (rw * 0.5);
            for (let c = -1; c <= cols; c++) {
              ctx.fillStyle = base;
              ctx.fillRect(c * rw + off + 2, r * rh + 2, rw - 4, rh - 3);
              ctx.fillStyle = `rgba(0,0,0,${(Math.random() * 0.1).toFixed(2)})`;
              ctx.fillRect(c * rw + off + 2, r * rh + 2, rw - 4, rh - 3);
            }
          }
        });
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3, 2);
        return tex;
      }

      function makePlasterTex(base = '#ebe4d8', line = '#d7cec0') {
        const tex = makeCanvasTex((ctx, w, h) => {
          ctx.fillStyle = base;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = line;
          ctx.lineWidth = 2;
          for (let y = 0; y < h; y += 32) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
          }
          for (let i = 0; i < 600; i++) {
            ctx.fillStyle = 'rgba(0,0,0,0.025)';
            ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
          }
        });
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(4, 2);
        return tex;
      }

      function makeSignTex(title, subtitle, bg, fg, accent = '#eab308') {
        return makeCanvasTex((ctx, w, h) => {
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = accent;
          ctx.lineWidth = 10;
          ctx.strokeRect(8, 8, w - 16, h - 16);

          ctx.fillStyle = fg;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          // Auto-ajuste de tipografía para que nunca se corte el texto
          let fontSize = subtitle ? 46 : 58;
          ctx.font = `800 ${fontSize}px Inter, sans-serif`;
          while (ctx.measureText(title).width > w - 54 && fontSize > 20) {
            fontSize -= 2;
            ctx.font = `800 ${fontSize}px Inter, sans-serif`;
          }
          ctx.fillText(title, w / 2, subtitle ? h * 0.39 : h * 0.5);

          if (subtitle) {
            ctx.fillStyle = accent;
            ctx.font = '700 24px Inter, sans-serif';
            ctx.fillText(subtitle, w / 2, h * 0.74);
          }
        }, 768, 180);
      }

      function makeCourtTex() {
        return makeCanvasTex((ctx, w, h) => {
          ctx.fillStyle = '#3b6e8c';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 6;
          ctx.strokeRect(18, 18, w - 36, h - 36);
          ctx.beginPath();
          ctx.moveTo(w / 2, 18); ctx.lineTo(w / 2, h - 18);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 42, 0, Math.PI * 2);
          ctx.stroke();
          // Áreas
          ctx.strokeRect(18, h * 0.28, 52, h * 0.44);
          ctx.strokeRect(w - 70, h * 0.28, 52, h * 0.44);
        }, 512, 320);
      }

      // --- Materiales institucionales (acabado mate realista, sin brillo plástico) ---
      const matPlaster = new THREE.MeshStandardMaterial({ map: makePlasterTex('#eee7dc', '#ded5c7'), roughness: 0.86, metalness: 0.03 });
      const matCream = new THREE.MeshStandardMaterial({ map: makePlasterTex('#f5f0e6', '#e5ddd0'), roughness: 0.85, metalness: 0.03 });
      const matBrick = new THREE.MeshStandardMaterial({ map: makeBrickTex('#a44c3a', '#d8cec4'), roughness: 0.88, metalness: 0.03 });
      const matInstBlue = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.72, metalness: 0.12 });
      const matAccentGold = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.65, metalness: 0.18 });
      const matConcrete = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9, metalness: 0.04 });
      const matDarkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.45 });
      const matRoofSheet = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.62, metalness: 0.35 });
      const matPatioTile = new THREE.MeshStandardMaterial({ color: 0xc8c0b4, roughness: 0.9 });
      const matGrass = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.92 });

      function createWindowMat(base = 0x1e293b, glow = 0xffe4a0) {
        const m = new THREE.MeshStandardMaterial({
          color: base,
          roughness: 0.22,
          metalness: 0.45,
          emissive: new THREE.Color(glow),
          emissiveIntensity: 0.05
        });
        emissiveWindows.push(m);
        return m;
      }

      const matClassWin = createWindowMat(0x23384d, 0xffdf9e);
      const matHallWin = createWindowMat(0x1e293b, 0x93c5fd);

      // --- Helpers arquitectónicos 3D ---
      function addWindowRow(parent, count, startPos, stepVec, rotY, w, h, frameMat, glassMat) {
        for (let i = 0; i < count; i++) {
          const wg = new THREE.Group();
          wg.position.set(
            startPos.x + stepVec.x * i,
            startPos.y + stepVec.y * i,
            startPos.z + stepVec.z * i
          );
          wg.rotation.y = rotY;

          const glass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.14, h - 0.14, 0.08), glassMat);
          glass.position.z = 0.02;
          wg.add(glass);

          // Marco 3D + antepecho + parteluz
          const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.12, 0.22), frameMat);
          top.position.set(0, h / 2, 0.08);
          wg.add(top);

          const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.14, 0.32), matConcrete);
          sill.position.set(0, -h / 2, 0.12);
          wg.add(sill);

          [-w / 2, w / 2].forEach((sx) => {
            const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.1, h, 0.2), frameMat);
            jamb.position.set(sx, 0, 0.07);
            wg.add(jamb);
          });

          const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.06, h - 0.1, 0.12), frameMat);
          mullV.position.z = 0.06;
          wg.add(mullV);

          const mullH = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.05, 0.12), frameMat);
          mullH.position.set(0, 0.12, 0.06);
          wg.add(mullH);

          parent.add(wg);
        }
      }

      function addFenceSegment(parent, x1, z1, x2, z2, h = 2.1) {
        const dx = x2 - x1, dz = z2 - z1;
        const len = Math.hypot(dx, dz);
        const angle = Math.atan2(dx, dz);

        const fg = new THREE.Group();
        fg.position.set(x1, 0, z1);
        fg.rotation.y = angle;

        // Murete bajo de hormigón/ladrillo
        const lowWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, len), matBrick);
        lowWall.position.set(0, 0.325, len / 2);
        fg.add(lowWall);

        // Barrotes de hierro
        const bars = Math.max(4, Math.floor(len * 3.2));
        for (let i = 0; i <= bars; i++) {
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, h - 0.6, 0.04), matDarkMetal);
          b.position.set(0, 0.65 + (h - 0.6) / 2, (i / bars) * len);
          fg.add(b);
        }
        [0.85, h - 0.12].forEach((ry) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, len), matDarkMetal);
          rail.position.set(0, ry, len / 2);
          fg.add(rail);
        });

        parent.add(fg);
      }

      function addBuildingLight(parent, x, y, z, color = 0xffe4a0, dist = 16, maxInt = 18) {
        const pt = new THREE.PointLight(color, 0, dist, 1.5);
        pt.position.set(x, y, z);
        parent.add(pt);
        buildingLights.push({ light: pt, maxInt });
      }

      function addRoofUtility(parent, x, y, z) {
        // Tanque de agua elevado + equipo de climatización
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.4), matConcrete);
        base.position.set(x, y + 0.45, z);
        parent.add(base);
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.72, 1.5, 10), matDarkMetal);
        tank.position.set(x, y + 1.65, z);
        parent.add(tank);
        const ac = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 1.1), matCream);
        ac.position.set(x + 2.2, y + 0.42, z);
        parent.add(ac);
      }

      function addTree(parent, x, z, scale = 1.0) {
        const tg = new THREE.Group();
        tg.position.set(x, 0, z);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.26 * scale, 2.5 * scale, 7), new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 }));
        trunk.position.y = 1.25 * scale;
        tg.add(trunk);
        const foliageMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.88, flatShading: true });
        const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45 * scale, 0), foliageMat);
        c1.position.y = 3.2 * scale;
        tg.add(c1);
        const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05 * scale, 0), new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.88, flatShading: true }));
        c2.position.set(0.7 * scale, 2.8 * scale, 0.5 * scale);
        tg.add(c2);
        parent.add(tg);
      }

      // =======================================================================
      // 1. BASE DEL PREDIO (1/4 DE CUADRA: 54m × 46m) + PATIO INTERNO
      // =======================================================================
      const lotBase = new THREE.Mesh(new THREE.BoxGeometry(54, 0.24, 46), matPatioTile);
      lotBase.position.set(0, 0.12, 0);
      root.add(lotBase);

      // =======================================================================
      // 1B. FOTOCOPIADORA / LIBRERÍA EN LA ESQUINA (ENTRADA POR VICENTE LÓPEZ)
      // Ocupa el vértice España (-X) y Vicente López (+Z), lindera a la escuela
      // =======================================================================
      const copyShop = new THREE.Group();
      copyShop.position.set(-19.5, 0.24, 16.2);
      root.add(copyShop);

      const matCopyWall = new THREE.MeshStandardMaterial({ map: makePlasterTex('#e6eef5', '#cdd9e5'), roughness: 0.84, metalness: 0.03 });
      const matCopyTrim = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.7, metalness: 0.1 });
      const matCopyWin = createWindowMat(0x1e293b, 0xfff3c4);

      // Cuerpo del local (12.6m sobre Vicente López × 11.4m sobre España × 4.2m alto)
      const copyBody = new THREE.Mesh(new THREE.BoxGeometry(12.6, 4.2, 11.4), matCopyWall);
      copyBody.position.y = 2.1;
      copyShop.add(copyBody);

      // Zócalo gris oscuro y cornisa/parapeto superior
      const copyPlinth = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.65, 11.6), matConcrete);
      copyPlinth.position.y = 0.325;
      copyShop.add(copyPlinth);

      const copyParapet = new THREE.Mesh(new THREE.BoxGeometry(12.9, 0.55, 11.7), matCopyTrim);
      copyParapet.position.y = 4.35;
      copyShop.add(copyParapet);

      // ENTRADA PRINCIPAL SOBRE VICENTE LÓPEZ (+Z, z = +5.7)
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.55, 0.22), matDarkMetal);
      doorFrame.position.set(-1.6, 1.32, 5.72);
      copyShop.add(doorFrame);

      const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.35, 0.25), matCopyWin);
      doorGlass.position.set(-1.6, 1.32, 5.74);
      copyShop.add(doorGlass);

      const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.14), matAccentGold);
      doorHandle.position.set(-0.98, 1.2, 5.88);
      copyShop.add(doorHandle);

      // Escalón de ingreso sobre Vicente López
      const entryStep = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 0.65), matConcrete);
      entryStep.position.set(-1.6, 0.08, 6.02);
      copyShop.add(entryStep);

      // Vidriera amplia sobre Vicente López (a la derecha de la puerta) con cartelitos/hojas
      addWindowRow(copyShop, 1, new THREE.Vector3(2.4, 1.55, 5.72), new THREE.Vector3(0, 0, 0), 0, 4.8, 2.05, matDarkMetal, matCopyWin);
      addWindowRow(copyShop, 1, new THREE.Vector3(-4.5, 1.65, 5.72), new THREE.Vector3(0, 0, 0), 0, 2.1, 1.85, matDarkMetal, matCopyWin);

      // Toldo acanalado sobre el frente de Vicente López
      const awningGroup = new THREE.Group();
      awningGroup.position.set(0.2, 3.05, 5.75);
      awningGroup.rotation.x = 0.28;
      for (let i = 0; i < 16; i++) {
        const stripeMat = i % 2 === 0 ? matCopyTrim : matCream;
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 1.45), stripeMat);
        rib.position.set(-5.1 + i * 0.68, 0, 0.72);
        awningGroup.add(rib);
      }
      copyShop.add(awningGroup);

      // Cartel principal luminoso mirando a Vicente López
      const copySignTex = makeSignTex('FOTOCOPIADORA • LIBRERÍA', 'IMPRESIONES • ANILLADOS • APUNTES', '#0f766e', '#ffffff', '#facc15');
      const copySign = new THREE.Mesh(
        new THREE.BoxGeometry(9.6, 1.15, 0.2),
        new THREE.MeshStandardMaterial({ map: copySignTex, emissiveMap: copySignTex, emissive: 0xffffff, emissiveIntensity: 0.2, roughness: 0.38 })
      );
      copySign.position.set(0.2, 3.78, 5.86);
      copyShop.add(copySign);
      emissiveWindows.push(copySign.material);

      // Frente sobre calle España (-X, x = -6.3): vidriera cerrada (sin puerta) + cartel secundario + aire acondicionado
      addWindowRow(copyShop, 2, new THREE.Vector3(-6.32, 1.7, -2.0), new THREE.Vector3(0, 0, 4.2), -Math.PI / 2, 3.1, 1.8, matDarkMetal, matCopyWin);

      const copySideSignTex = makeSignTex('FOTOCOPIAS', 'ENTRADA POR VICENTE LÓPEZ →', '#0f172a', '#f8fafc', '#2dd4bf');
      const copySideSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.95, 5.4),
        new THREE.MeshStandardMaterial({ map: copySideSignTex, emissiveMap: copySideSignTex, emissive: 0xffffff, emissiveIntensity: 0.18, roughness: 0.4 })
      );
      copySideSign.position.set(-6.42, 3.65, 0.6);
      copyShop.add(copySideSign);
      emissiveWindows.push(copySideSign.material);

      // Unidad de aire acondicionado y pizarra de vereda sobre Vicente López
      const acUnit = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.55, 0.85), matCream);
      acUnit.position.set(-6.48, 3.2, -4.1);
      copyShop.add(acUnit);

      const aFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.92, 0.45), matDarkMetal);
      aFrame.position.set(0.1, 0.46, 6.75);
      copyShop.add(aFrame);

      // Luz interior/vereda de la fotocopiadora (se enciende al atardecer y noche)
      addBuildingLight(copyShop, -0.5, 2.7, 6.6, 0xffe4a0, 14, 15);

      // Cancha polideportiva pintada en el patio interno (entre las alas y el gimnasio)
      const courtMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(18, 12),
        new THREE.MeshStandardMaterial({ map: makeCourtTex(), roughness: 0.85 })
      );
      courtMesh.rotation.x = -Math.PI / 2;
      courtMesh.position.set(-10.5, 0.26, 2.0);
      root.add(courtMesh);

      // Aros de básquet en el patio
      [-18.8, -2.2].forEach((ax, idx) => {
        const dir = idx === 0 ? 1 : -1;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 8), matDarkMetal);
        pole.position.set(ax, 1.8, 2.0);
        root.add(pole);
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 1.4), matCream);
        board.position.set(ax + dir * 0.45, 3.2, 2.0);
        root.add(board);
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.03, 6, 12), new THREE.MeshStandardMaterial({ color: 0xea580c }));
        hoop.rotation.x = Math.PI / 2;
        hoop.position.set(ax + dir * 0.72, 2.9, 2.0);
        root.add(hoop);
      });

      // Mástil central con Bandera Argentina flameando
      const flagpole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 8.2, 8), matConcrete);
      flagpole.position.set(-14.5, 4.1, 12.2);
      root.add(flagpole);

      const flagTex = makeCanvasTex((ctx, w, h) => {
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(0, 0, w, h / 3);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, h / 3, w, h / 3);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(0, (h * 2) / 3, w, h / 3);
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(w / 2, h / 2, 18, 0, Math.PI * 2); ctx.fill();
      }, 256, 150);
      const flag = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 1.15, 6, 2),
        new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.7 })
      );
      flag.position.set(-13.55, 7.3, 12.2);
      root.add(flag);
      animatedFlags.push(flag);

      // =======================================================================
      // 2. ALA PRINCIPAL SOBRE VICENTE LÓPEZ 1786 (3 PLANTAS + PÓRTICO DE ACCESO)
      // =======================================================================
      const wingVicente = new THREE.Group();
      root.add(wingVicente);

      // Cuerpo largo principal (38m de frente × 11m de fondo × 10.6m de alto)
      const mainBody = new THREE.Mesh(new THREE.BoxGeometry(38, 10.6, 11.2), matPlaster);
      mainBody.position.set(6.5, 5.5, 16.5);
      wingVicente.add(mainBody);

      // Zócalo de ladrillo visto en toda la planta baja
      const plinthV = new THREE.Mesh(new THREE.BoxGeometry(38.3, 3.3, 11.4), matBrick);
      plinthV.position.set(6.5, 1.85, 16.5);
      wingVicente.add(plinthV);

      // Franjas institucionales azul marino y cornisas entre pisos
      [3.6, 7.1, 10.7].forEach((cy) => {
        const band = new THREE.Mesh(new THREE.BoxGeometry(38.5, 0.36, 11.6), cy === 10.7 ? matInstBlue : matCream);
        band.position.set(6.5, cy, 16.5);
        wingVicente.add(band);
      });

      // Pórtico de ingreso principal (Vicente López 1786) con columnas, marquesina y escalinata
      const porticoX = 3.0;
      const porticoCanopy = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.55, 3.2), matInstBlue);
      porticoCanopy.position.set(porticoX, 4.15, 22.8);
      wingVicente.add(porticoCanopy);

      const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.14, 3.3), matAccentGold);
      canopyTrim.position.set(porticoX, 4.45, 22.8);
      wingVicente.add(canopyTrim);

      [-4.6, -1.6, 1.6, 4.6].forEach((cx) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.9, 0.45), matCream);
        col.position.set(porticoX + cx, 2.15, 23.9);
        wingVicente.add(col);
      });

      // Puertas vidriadas dobles de entrada principal iluminadas desde adentro
      const entryGlass = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.2, 0.25), matHallWin);
      entryGlass.position.set(porticoX, 1.85, 22.18);
      wingVicente.add(entryGlass);

      // Cartel institucional grande sobre la marquesina de Vicente López
      const mainSignTex = makeSignTex('ESCUELA INTEGRAL JORGE LUIS BORGES', 'NIVEL INICIAL • PRIMARIA • SECUNDARIA', '#1e3a5f', '#ffffff', '#eab308');
      const mainSign = new THREE.Mesh(
        new THREE.BoxGeometry(10.2, 1.55, 0.22),
        new THREE.MeshStandardMaterial({ map: mainSignTex, emissiveMap: mainSignTex, emissive: 0xffffff, emissiveIntensity: 0.15, roughness: 0.4 })
      );
      mainSign.position.set(porticoX, 5.4, 22.35);
      wingVicente.add(mainSign);
      emissiveWindows.push(mainSign.material);

      // Filas de ventanales de aulas en Planta Baja, 1° Piso y 2° Piso (frente Vicente López)
      addWindowRow(wingVicente, 3, new THREE.Vector3(-10.5, 1.95, 22.2), new THREE.Vector3(3.1, 0, 0), 0, 2.2, 1.75, matDarkMetal, matClassWin);
      addWindowRow(wingVicente, 4, new THREE.Vector3(11.5, 1.95, 22.2), new THREE.Vector3(3.2, 0, 0), 0, 2.2, 1.75, matDarkMetal, matClassWin);

      addWindowRow(wingVicente, 10, new THREE.Vector3(-10.5, 5.4, 22.15), new THREE.Vector3(3.45, 0, 0), 0, 2.4, 1.9, matInstBlue, matClassWin);
      addWindowRow(wingVicente, 10, new THREE.Vector3(-10.5, 8.9, 22.15), new THREE.Vector3(3.45, 0, 0), 0, 2.4, 1.9, matInstBlue, matClassWin);

      // Ventanas que dan al patio interno (-Z de este ala)
      addWindowRow(wingVicente, 8, new THREE.Vector3(-8.5, 5.4, 10.85), new THREE.Vector3(3.8, 0, 0), Math.PI, 2.5, 1.85, matInstBlue, matClassWin);
      addWindowRow(wingVicente, 8, new THREE.Vector3(-8.5, 8.9, 10.85), new THREE.Vector3(3.8, 0, 0), Math.PI, 2.5, 1.85, matInstBlue, matClassWin);

      addRoofUtility(wingVicente, 18, 10.8, 15.5);
      addBuildingLight(wingVicente, porticoX, 3.6, 23.2, 0xffdf9e, 18, 20);

      // =======================================================================
      // 3. ALA SOBRE CALLE ESPAÑA (349 — NIVEL INICIAL + ACCESO ESPACIO BORGES)
      // =======================================================================
      const wingEspana = new THREE.Group();
      root.add(wingEspana);

      // Volumen principal sobre calle España (32m a lo largo de España × 11m de fondo × 8.2m de alto)
      const espBody = new THREE.Mesh(new THREE.BoxGeometry(11.0, 8.2, 32.0), matCream);
      espBody.position.set(-20.5, 4.3, -6.0);
      wingEspana.add(espBody);

      const espPlinth = new THREE.Mesh(new THREE.BoxGeometry(11.3, 3.0, 32.3), matBrick);
      espPlinth.position.set(-20.5, 1.7, -6.0);
      wingEspana.add(espPlinth);

      // Cornisa superior azul
      const espCornice = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.45, 32.6), matInstBlue);
      espCornice.position.set(-20.5, 8.5, -6.0);
      wingEspana.add(espCornice);

      // Módulo saliente moderno de "ESPACIO BORGES" (España 349 — Teatro / Centro Cultural)
      const espacioBox = new THREE.Mesh(new THREE.BoxGeometry(3.2, 7.6, 11.5), matInstBlue);
      espacioBox.position.set(-25.8, 4.0, -9.5);
      wingEspana.add(espacioBox);

      const espacioAlum = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 10.5), matAccentGold);
      espacioAlum.position.set(-27.2, 3.9, -9.5);
      wingEspana.add(espacioAlum);

      const espacioDoor = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.1, 6.2), matHallWin);
      espacioDoor.position.set(-27.42, 1.8, -9.5);
      wingEspana.add(espacioDoor);

      const espacioSignTex = makeSignTex('ESPACIO BORGES', 'AUDITORIO • TEATRO • CULTURA — ESPAÑA 349', '#0f172a', '#f8fafc', '#a855f7');
      const espacioSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 1.45, 9.2),
        new THREE.MeshStandardMaterial({ map: espacioSignTex, emissiveMap: espacioSignTex, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.35 })
      );
      espacioSign.position.set(-27.5, 5.8, -9.5);
      wingEspana.add(espacioSign);
      emissiveWindows.push(espacioSign.material);

      // Ventanas de aulas sobre calle España (sector Nivel Inicial / Primaria hacia la esquina)
      addWindowRow(wingEspana, 4, new THREE.Vector3(-26.1, 1.9, -0.5), new THREE.Vector3(0, 0, 3.2), -Math.PI / 2, 2.2, 1.7, matDarkMetal, matClassWin);
      addWindowRow(wingEspana, 4, new THREE.Vector3(-26.1, 5.6, -0.5), new THREE.Vector3(0, 0, 3.2), -Math.PI / 2, 2.2, 1.85, matInstBlue, matClassWin);

      // Detalles de color sutiles en el sector Nivel Inicial (baranda/toldo)
      const kinderCanopy = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.25, 8.5), matAccentGold);
      kinderCanopy.position.set(-26.8, 3.6, 4.5);
      wingEspana.add(kinderCanopy);

      addRoofUtility(wingEspana, -20.5, 8.6, 4.5);
      addBuildingLight(wingEspana, -28.0, 3.4, -9.5, 0xd8b4fe, 16, 18);

      // =======================================================================
      // 4. GRAN NAVE CENTRAL (GIMNASIO CUBIERTO / SUM / TEATRO — CORAZÓN DEL PREDIO)
      // En tu captura de Google Maps se ve este gran volumen rectangular amarillo en el centro-fondo!
      // =======================================================================
      const gymHall = new THREE.Group();
      gymHall.position.set(10.5, 0.24, -6.5);
      root.add(gymHall);

      // Gran nave de 26m × 24m × 9.2m de alto
      const hallWalls = new THREE.Mesh(new THREE.BoxGeometry(26, 9.2, 24), matPlaster);
      hallWalls.position.y = 4.6;
      gymHall.add(hallWalls);

      // Contrafuertes estructurales exteriores (rompen el cubo y le dan escala real de polideportivo)
      for (let gz = -10; gz <= 10; gz += 4) {
        const ribL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 9.5, 0.65), matConcrete);
        ribL.position.set(-13.1, 4.75, gz);
        gymHall.add(ribL);
        const ribR = ribL.clone(); ribR.position.x = 13.1; gymHall.add(ribR);
      }

      // Techo parabólico / abovedado metálico de gimnasio escolar (súper reconocible desde el aire!)
      const vaultGeo = new THREE.CylinderGeometry(13.2, 13.2, 24.6, 16, 1, false, -Math.PI / 2, Math.PI);
      vaultGeo.rotateZ(Math.PI / 2);
      vaultGeo.rotateY(Math.PI / 2);
      vaultGeo.scale(1, 0.26, 1);
      const vaultRoof = new THREE.Mesh(vaultGeo, matRoofSheet);
      vaultRoof.position.set(0, 9.2, 0);
      gymHall.add(vaultRoof);

      // Ventanales altos (clerestory) del gimnasio mirando al patio interno (-X)
      addWindowRow(gymHall, 5, new THREE.Vector3(-13.1, 6.8, -8.5), new THREE.Vector3(0, 0, 4.2), -Math.PI / 2, 3.0, 2.1, matInstBlue, matHallWin);

      // Galería techada que conecta el patio con el gimnasio cubierto
      const galleryRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 22), matInstBlue);
      galleryRoof.position.set(-14.6, 3.6, 0);
      gymHall.add(galleryRoof);
      for (let pz = -9.5; pz <= 9.5; pz += 3.8) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.6, 8), matCream);
        p.position.set(-15.9, 1.8, pz);
        gymHall.add(p);
      }

      // Luz interior del patio / galería
      addBuildingLight(gymHall, -14.8, 3.2, 0, 0xffe4a0, 20, 16);

      // Habilitar sombras en todo el complejo
      root.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });

      // --- API pública del módulo ---
      function setTimeOfDay(mode) {
        const isNight = mode === 'night';
        const isSunset = mode === 'sunset';
        const winInt = isNight ? 1.35 : (isSunset ? 0.55 : 0.04);
        emissiveWindows.forEach((m) => { m.emissiveIntensity = winInt; });
        buildingLights.forEach(({ light, maxInt }) => {
          light.intensity = isNight ? maxInt : (isSunset ? maxInt * 0.45 : 0);
        });
      }

      function update(elapsed) {
        // Ondulación suave de la bandera argentina en el patio
        animatedFlags.forEach((f) => {
          const pos = f.geometry.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const wave = Math.sin(elapsed * 4.5 + x * 2.5) * 0.08 * ((x + 0.95) / 1.9);
            pos.setZ(i, wave);
          }
          pos.needsUpdate = true;
        });
      }

      return { group: root, setTimeOfDay, update };
    }

    // =========================================================================
    // VISOR 3D INTERACTIVO (CALLES ESPAÑA Y VICENTE LÓPEZ + CONTEXTO BARRIAL)
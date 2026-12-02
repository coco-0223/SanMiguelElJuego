    function createDiscoSuitTexture(THREE) {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');

      const grad = ctx.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.5, '#f4f7fc');
      grad.addColorStop(1, '#e6ecf7');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);

      ctx.strokeStyle = 'rgba(180, 195, 225, 0.22)';
      ctx.lineWidth = 1;
      for (let i = -256; i < 512; i += 8) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 256, 256);
        ctx.stroke();
      }

      let seed = 1337;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let i = 0; i < 420; i++) {
        const x = rand() * 256;
        const y = rand() * 256;
        const r = 0.6 + rand() * 1.45;
        const pick = rand();
        if (pick > 0.72) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        } else if (pick > 0.36) {
          ctx.fillStyle = 'rgba(224, 238, 255, 0.78)';
        } else {
          ctx.fillStyle = 'rgba(255, 232, 240, 0.68)';
        }
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 2);
      return tex;
    }

    function createBellBottomTexture(THREE) {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 256, 256);

      const stripePositions = [24, 76, 128, 180, 232];
      ctx.fillStyle = '#111318';
      for (const x of stripePositions) {
        ctx.fillRect(x, 0, 7, 256);
        ctx.fillStyle = 'rgba(30, 41, 59, 0.38)';
        ctx.fillRect(x + 7, 0, 2, 256);
        ctx.fillStyle = '#111318';
      }

      let seed = 4242;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1, 2);
      return tex;
    }

    function createRosePetalTexture(THREE) {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');

      const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
      grad.addColorStop(0, '#ff4769');
      grad.addColorStop(0.65, '#dc143c');
      grad.addColorStop(1, '#7f081e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);

      ctx.strokeStyle = 'rgba(255, 180, 195, 0.28)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 20; i++) {
        ctx.beginPath();
        ctx.moveTo(64, 64);
        const angle = (i / 20) * Math.PI * 2;
        ctx.lineTo(64 + Math.cos(angle) * 58, 64 + Math.sin(angle) * 58);
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function createHairTexture(THREE) {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#4b5563';
      ctx.fillRect(0, 0, 128, 128);

      let seed = 909;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let i = 0; i < 90; i++) {
        const y = rand() * 128;
        ctx.strokeStyle = rand() > 0.45 ? 'rgba(203, 213, 225, 0.5)' : 'rgba(31, 41, 55, 0.55)';
        ctx.lineWidth = 1 + rand() * 1.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(42, y - 6, 86, y + 6, 128, y);
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      return tex;
    }

    function createTileFloorTexture(THREE) {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#1e2433';
      ctx.fillRect(0, 0, 512, 512);

      const tile = 64;
      for (let y = 0; y < 512; y += tile) {
        for (let x = 0; x < 512; x += tile) {
          const isAlt = ((x / tile + y / tile) % 2) === 0;
          ctx.fillStyle = isAlt ? '#272f42' : '#22293a';
          ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);

          ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 1.5, y + 1.5, tile - 3, tile - 3);
        }
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(8, 8);
      return tex;
    }

    function createHatMesh(THREE, suitMat, trimMat, goldMat) {
      const hatGroup = new THREE.Group();
      hatGroup.name = 'SanRomantico_Hat';

      // Ala ancha proporcionada a la cabeza estilizada grande (~0.45m de radio)
      const brimGeo = new THREE.CylinderGeometry(0.44, 0.47, 0.024, 42);
      const brimMesh = new THREE.Mesh(brimGeo, suitMat);
      brimMesh.position.y = 0.012;
      brimMesh.castShadow = true;
      brimMesh.receiveShadow = true;
      hatGroup.add(brimMesh);

      // Reborde tubular grueso alrededor del ala
      const rimGeo = new THREE.TorusGeometry(0.455, 0.011, 12, 48);
      rimGeo.rotateX(Math.PI / 2);
      const rimMesh = new THREE.Mesh(rimGeo, suitMat);
      rimMesh.position.y = 0.016;
      rimMesh.castShadow = true;
      hatGroup.add(rimMesh);

      // Copa esculpida con ligero ahusamiento
      const crownGeo = new THREE.CylinderGeometry(0.185, 0.215, 0.185, 36);
      const crownMesh = new THREE.Mesh(crownGeo, suitMat);
      crownMesh.position.y = 0.108;
      crownMesh.castShadow = true;
      crownMesh.receiveShadow = true;
      hatGroup.add(crownMesh);

      // Corona superior con hendidura central estilo sombrero de gala
      const topCapGeo = new THREE.SphereGeometry(0.188, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.52);
      const topCapMesh = new THREE.Mesh(topCapGeo, suitMat);
      topCapMesh.position.y = 0.198;
      topCapMesh.scale.set(1, 0.26, 1.05);
      topCapMesh.castShadow = true;
      hatGroup.add(topCapMesh);

      const creaseGeo = new THREE.CapsuleGeometry(0.022, 0.14, 6, 12);
      creaseGeo.rotateX(Math.PI / 2);
      const creaseMesh = new THREE.Mesh(creaseGeo, trimMat);
      creaseMesh.position.set(0, 0.236, 0);
      creaseMesh.scale.set(1.4, 0.3, 1);
      hatGroup.add(creaseMesh);

      // Cinta doble con hebilla dorada lateral
      const bandGeo = new THREE.CylinderGeometry(0.213, 0.218, 0.034, 36);
      const bandMesh = new THREE.Mesh(bandGeo, trimMat);
      bandMesh.position.y = 0.036;
      hatGroup.add(bandMesh);

      const bandAccentGeo = new THREE.TorusGeometry(0.215, 0.004, 8, 36);
      bandAccentGeo.rotateX(Math.PI / 2);
      const bandAccent = new THREE.Mesh(bandAccentGeo, suitMat);
      bandAccent.position.y = 0.036;
      hatGroup.add(bandAccent);

      const hatBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.036, 0.044), goldMat);
      hatBuckle.position.set(0.214, 0.036, 0.03);
      hatBuckle.rotation.y = -0.15;
      hatGroup.add(hatBuckle);

      return hatGroup;
    }

    function createRoseMesh(THREE, petalMat, leafMat) {
      const roseGroup = new THREE.Group();
      roseGroup.name = 'SanRomantico_Rose';

      // Centro en espiral
      const coreGeo = new THREE.ConeGeometry(0.022, 0.032, 14);
      const coreMesh = new THREE.Mesh(coreGeo, petalMat);
      coreMesh.position.set(0, 0.015, 0.014);
      coreMesh.rotation.x = Math.PI * 0.45;
      coreMesh.castShadow = true;
      roseGroup.add(coreMesh);

      // 14 pÃ©talos en doble corona escalonada
      const petalCount = 14;
      for (let i = 0; i < petalCount; i++) {
        const isInner = i < 6;
        const angle = (i / (isInner ? 6 : 8)) * Math.PI * 2 + (isInner ? 0 : 0.35);
        const radius = isInner ? 0.024 : 0.042;
        const pGeo = new THREE.SphereGeometry(isInner ? 0.02 : 0.026, 12, 12);
        pGeo.scale(1.2, 0.9, 0.38);
        const petal = new THREE.Mesh(pGeo, petalMat);
        petal.position.set(
          Math.cos(angle) * radius,
          0.006 + (i % 3) * 0.003,
          0.014 + Math.sin(angle) * radius
        );
        petal.lookAt(
          Math.cos(angle) * (radius + 0.12),
          0.028,
          0.014 + Math.sin(angle) * (radius + 0.12)
        );
        petal.castShadow = true;
        roseGroup.add(petal);
      }

      // Base/cÃ¡liz verde bajo la flor
      const calyx = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), leafMat);
      calyx.position.set(0, 0.002, 0.004);
      calyx.scale.set(1.2, 0.6, 1.2);
      roseGroup.add(calyx);

      // Tallo verde
      const stemGeo = new THREE.CylinderGeometry(0.0055, 0.004, 0.085, 8);
      const stemMesh = new THREE.Mesh(stemGeo, leafMat);
      stemMesh.position.set(0, -0.038, 0.004);
      stemMesh.rotation.z = 0.18;
      roseGroup.add(stemMesh);

      // Tres hojas verdes esculpidas
      const leafConfigs = [
        { x: -0.024, y: -0.022, rz: -1.05, rx: 0.35 },
        { x: 0.025, y: -0.028, rz: 1.05, rx: 0.3 },
        { x: -0.016, y: -0.048, rz: -0.85, rx: 0.25 }
      ];
      for (const cfg of leafConfigs) {
        const leafGeo = new THREE.ConeGeometry(0.017, 0.042, 7);
        leafGeo.scale(1.25, 1, 0.24);
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        leaf.position.set(cfg.x, cfg.y, 0.008);
        leaf.rotation.z = cfg.rz;
        leaf.rotation.x = cfg.rx;
        roseGroup.add(leaf);
      }

      return roseGroup;
    }

    /**
     * Construye la cabeza grande estilizada con rostro esculpido en mÃºltiples piezas 3D:
     * crÃ¡neo, mandÃ­bula/mentÃ³n, pÃ³mulos, nariz con puente y fosas, boca sutil ocultable,
     * ojos con iris/pupila/brillo, pÃ¡rpados, cejas arqueadas, orejas, patillas,
     * bigote, barba con candado, melena ondulada volumÃ©trica y sombrero grande blanco.
     */
    function createDetailedHead(THREE, mats) {
      const {
        skinMat,
        cheekMat,
        lipMat,
        hairMat,
        silverHairMat,
        eyeWhiteMat,
        irisMat,
        darkTrimMat,
        discoSuitMat,
        goldMat
      } = mats;

      const headGroup = new THREE.Group();
      headGroup.name = 'Rig_Head';

      // Cuello anatÃ³mico
      const neckMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.066, 0.076, 0.10, 18),
        skinMat
      );
      neckMesh.position.y = 0.035;
      neckMesh.castShadow = true;
      headGroup.add(neckMesh);

      // Pivote de cabeza (escala grande caricaturesca ~0.35m de alto)
      const faceRig = new THREE.Group();
      faceRig.position.set(0, 0.215, 0.012);
      headGroup.add(faceRig);

      // CrÃ¡neo superior
      const cranium = new THREE.Mesh(
        new THREE.SphereGeometry(0.168, 28, 24),
        skinMat
      );
      cranium.position.set(0, 0.025, 0);
      cranium.scale.set(0.95, 1.08, 1.03);
      cranium.castShadow = true;
      cranium.receiveShadow = true;
      faceRig.add(cranium);

      // MandÃ­bula inferior y mentÃ³n marcado
      const jaw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.132, 0.095, 0.13, 22),
        skinMat
      );
      jaw.position.set(0, -0.078, 0.024);
      jaw.scale.set(0.98, 1, 1.06);
      jaw.castShadow = true;
      faceRig.add(jaw);

      const chin = new THREE.Mesh(
        new THREE.SphereGeometry(0.062, 18, 14),
        skinMat
      );
      chin.position.set(0, -0.135, 0.072);
      chin.scale.set(1.12, 0.78, 0.95);
      chin.castShadow = true;
      faceRig.add(chin);

      // PÃ³mulos, arcos superciliares, cejas, ojos completos y orejas
      for (const side of [-1, 1]) {
        const cheek = new THREE.Mesh(
          new THREE.SphereGeometry(0.056, 16, 14),
          cheekMat
        );
        cheek.position.set(side * 0.092, -0.018, 0.118);
        cheek.scale.set(1.05, 0.85, 0.78);
        faceRig.add(cheek);

        const browBone = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.015, 0.048, 6, 10),
          skinMat
        );
        browBone.position.set(side * 0.064, 0.056, 0.148);
        browBone.rotation.z = Math.PI * 0.5 - side * 0.16;
        faceRig.add(browBone);

        const brow = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.013, 0.052, 6, 12),
          darkTrimMat
        );
        brow.position.set(side * 0.066, 0.068, 0.156);
        brow.rotation.z = Math.PI * 0.5 - side * 0.22;
        brow.rotation.y = side * 0.18;
        faceRig.add(brow);

        // Ojo completo: esclerÃ³tica + iris + pupila + brillo + pÃ¡rpados
        const eyeSocket = new THREE.Group();
        eyeSocket.position.set(side * 0.062, 0.026, 0.146);
        eyeSocket.rotation.y = side * 0.16;
        faceRig.add(eyeSocket);

        const eyeball = new THREE.Mesh(
          new THREE.SphereGeometry(0.026, 16, 14),
          eyeWhiteMat
        );
        eyeball.scale.set(1.12, 0.88, 0.75);
        eyeSocket.add(eyeball);

        const iris = new THREE.Mesh(
          new THREE.SphereGeometry(0.015, 14, 12),
          irisMat
        );
        iris.position.set(-side * 0.002, 0.001, 0.015);
        iris.scale.set(1, 1, 0.55);
        eyeSocket.add(iris);

        const pupil = new THREE.Mesh(
          new THREE.SphereGeometry(0.008, 10, 10),
          darkTrimMat
        );
        pupil.position.set(-side * 0.002, 0.001, 0.021);
        eyeSocket.add(pupil);

        const glint = new THREE.Mesh(
          new THREE.SphereGeometry(0.0036, 8, 8),
          eyeWhiteMat
        );
        glint.position.set(0.005, 0.006, 0.024);
        eyeSocket.add(glint);

        const upperLid = new THREE.Mesh(
          new THREE.SphereGeometry(0.0285, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
          skinMat
        );
        upperLid.rotation.x = -0.25;
        upperLid.scale.set(1.14, 0.9, 0.78);
        eyeSocket.add(upperLid);

        const lashLine = new THREE.Mesh(
          new THREE.TorusGeometry(0.027, 0.0028, 6, 16, Math.PI * 0.85),
          darkTrimMat
        );
        lashLine.position.set(0, 0.002, 0.014);
        lashLine.rotation.z = 0.24;
        eyeSocket.add(lashLine);

        // Oreja esculpida
        const earGroup = new THREE.Group();
        earGroup.position.set(side * 0.162, 0.008, -0.005);
        earGroup.rotation.y = -side * 0.28;
        earGroup.rotation.z = -side * 0.08;
        faceRig.add(earGroup);

        const earOuter = new THREE.Mesh(
          new THREE.SphereGeometry(0.036, 14, 14),
          skinMat
        );
        earOuter.scale.set(0.38, 1.15, 0.78);
        earOuter.castShadow = true;
        earGroup.add(earOuter);

        const earInner = new THREE.Mesh(
          new THREE.SphereGeometry(0.022, 10, 10),
          cheekMat
        );
        earInner.position.set(side * 0.005, 0.004, 0.004);
        earInner.scale.set(0.3, 0.9, 0.65);
        earGroup.add(earInner);
      }

      // Nariz esculpida: puente nasal + punta + aletas nasales
      const noseGroup = new THREE.Group();
      noseGroup.position.set(0, -0.006, 0.165);
      faceRig.add(noseGroup);

      const noseBridge = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.016, 0.044, 6, 12),
        skinMat
      );
      noseBridge.position.set(0, 0.014, 0.006);
      noseBridge.rotation.x = -0.34;
      noseBridge.castShadow = true;
      noseGroup.add(noseBridge);

      const noseTip = new THREE.Mesh(
        new THREE.SphereGeometry(0.025, 16, 14),
        skinMat
      );
      noseTip.position.set(0, -0.012, 0.022);
      noseTip.scale.set(1.05, 0.88, 1.05);
      noseTip.castShadow = true;
      noseGroup.add(noseTip);

      for (const side of [-1, 1]) {
        const nostrilWing = new THREE.Mesh(
          new THREE.SphereGeometry(0.015, 12, 10),
          skinMat
        );
        nostrilWing.position.set(side * 0.018, -0.016, 0.011);
        noseGroup.add(nostrilWing);
      }

      // Boca y labios sutiles siguiendo la curvatura de la mandÃ­bula (ocultables vÃ­a setLipsVisible)
      const lipsGroup = new THREE.Group();
      lipsGroup.name = 'SanRomantico_Lips';
      lipsGroup.position.set(0, -0.076, 0.144);
      faceRig.add(lipsGroup);

      const mouthLineMat = new THREE.MeshStandardMaterial({
        color: 0x6b382c,
        roughness: 0.7,
        metalness: 0.02
      });

      const upperLipCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.036, 0.002, -0.007),
        new THREE.Vector3(-0.016, 0.0055, 0.001),
        new THREE.Vector3(0.0, 0.0035, 0.003),
        new THREE.Vector3(0.016, 0.0065, 0.001),
        new THREE.Vector3(0.038, 0.0055, -0.007)
      ]);
      const upperLip = new THREE.Mesh(
        new THREE.TubeGeometry(upperLipCurve, 18, 0.004, 8, false),
        lipMat
      );
      lipsGroup.add(upperLip);

      const lowerLipCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.032, 0.0015, -0.006),
        new THREE.Vector3(-0.014, -0.004, 0.002),
        new THREE.Vector3(0.0, -0.0055, 0.0038),
        new THREE.Vector3(0.014, -0.003, 0.002),
        new THREE.Vector3(0.034, 0.004, -0.006)
      ]);
      const lowerLip = new THREE.Mesh(
        new THREE.TubeGeometry(lowerLipCurve, 18, 0.0048, 8, false),
        lipMat
      );
      lipsGroup.add(lowerLip);

      const smirkLineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.037, 0.002, -0.006),
        new THREE.Vector3(-0.015, 0.0005, 0.0025),
        new THREE.Vector3(0.0, -0.0005, 0.0042),
        new THREE.Vector3(0.015, 0.0015, 0.0025),
        new THREE.Vector3(0.039, 0.0055, -0.006)
      ]);
      const smirkLine = new THREE.Mesh(
        new THREE.TubeGeometry(smirkLineCurve, 18, 0.002, 6, false),
        mouthLineMat
      );
      lipsGroup.add(smirkLine);

      headGroup.userData.lipsGroup = lipsGroup;

      // Bigote entrecano esculpido en dos alas curvas
      for (const side of [-1, 1]) {
        const stache = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.014, 0.056, 6, 12),
          hairMat
        );
        stache.position.set(side * 0.036, -0.058, 0.148);
        stache.rotation.z = Math.PI * 0.5 + side * 0.28;
        stache.rotation.y = side * 0.24;
        stache.scale.set(1, 1, 0.72);
        faceRig.add(stache);

        const stacheHighlight = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.008, 0.036, 4, 8),
          silverHairMat
        );
        stacheHighlight.position.set(side * 0.042, -0.055, 0.155);
        stacheHighlight.rotation.z = Math.PI * 0.5 + side * 0.3;
        stacheHighlight.rotation.y = side * 0.22;
        faceRig.add(stacheHighlight);
      }

      // Barba esculpida con canas (mentÃ³n, laterales y patillas)
      const beardChin = new THREE.Mesh(
        new THREE.SphereGeometry(0.078, 18, 14),
        hairMat
      );
      beardChin.position.set(0, -0.132, 0.088);
      beardChin.scale.set(1.22, 0.78, 0.92);
      beardChin.castShadow = true;
      faceRig.add(beardChin);

      const beardSilverPatch = new THREE.Mesh(
        new THREE.SphereGeometry(0.042, 12, 10),
        silverHairMat
      );
      beardSilverPatch.position.set(0, -0.142, 0.132);
      beardSilverPatch.scale.set(1.1, 0.65, 0.6);
      faceRig.add(beardSilverPatch);

      for (const side of [-1, 1]) {
        const jawBeard = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.032, 0.085, 6, 12),
          hairMat
        );
        jawBeard.position.set(side * 0.095, -0.092, 0.068);
        jawBeard.rotation.z = side * 0.52;
        jawBeard.rotation.x = 0.22;
        jawBeard.scale.set(0.85, 1, 0.85);
        faceRig.add(jawBeard);

        const sideburn = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.024, 0.068, 6, 10),
          silverHairMat
        );
        sideburn.position.set(side * 0.145, -0.015, 0.042);
        sideburn.rotation.z = side * 0.14;
        sideburn.scale.set(0.75, 1, 0.85);
        faceRig.add(sideburn);
      }

      // Melena ondulada gris plata asomando por debajo del sombrero grande
      const hairCrown = new THREE.Mesh(
        new THREE.SphereGeometry(0.184, 24, 18),
        hairMat
      );
      hairCrown.position.set(0, 0.052, -0.022);
      hairCrown.scale.set(1.06, 0.96, 1.08);
      hairCrown.castShadow = true;
      faceRig.add(hairCrown);

      // Mechas laterales onduladas y rulos traseros
      const lockConfigs = [
        // Flequillo ondulado asomando sobre la frente
        { x: -0.075, y: 0.118, z: 0.138, sx: 1.5, sy: 0.82, sz: 0.95, rz: 0.35, silver: true },
        { x: 0.045, y: 0.125, z: 0.145, sx: 1.65, sy: 0.85, sz: 0.95, rz: -0.28, silver: false },
        { x: 0.115, y: 0.095, z: 0.115, sx: 1.25, sy: 0.8, sz: 0.9, rz: -0.52, silver: true },
        // Lados voluminosos
        { x: -0.175, y: 0.065, z: 0.032, sx: 0.9, sy: 1.2, sz: 1.2, rz: 0.3, silver: false },
        { x: 0.175, y: 0.065, z: 0.032, sx: 0.9, sy: 1.2, sz: 1.2, rz: -0.3, silver: false },
        { x: -0.185, y: -0.012, z: -0.035, sx: 0.95, sy: 1.25, sz: 1.15, rz: 0.22, silver: true },
        { x: 0.185, y: -0.012, z: -0.035, sx: 0.95, sy: 1.25, sz: 1.15, rz: -0.22, silver: true },
        { x: -0.162, y: -0.072, z: -0.078, sx: 0.92, sy: 1.1, sz: 1.0, rz: 0.4, silver: false },
        { x: 0.162, y: -0.072, z: -0.078, sx: 0.92, sy: 1.1, sz: 1.0, rz: -0.4, silver: false },
        // Melena trasera ondulada
        { x: -0.088, y: -0.045, z: -0.165, sx: 1.15, sy: 1.35, sz: 0.95, rz: 0.15, silver: false },
        { x: 0.0, y: -0.055, z: -0.178, sx: 1.25, sy: 1.4, sz: 0.95, rz: 0.0, silver: true },
        { x: 0.088, y: -0.045, z: -0.165, sx: 1.15, sy: 1.35, sz: 0.95, rz: -0.15, silver: false }
      ];

      for (const cfg of lockConfigs) {
        const lock = new THREE.Mesh(
          new THREE.SphereGeometry(0.058, 14, 12),
          cfg.silver ? silverHairMat : hairMat
        );
        lock.position.set(cfg.x, cfg.y, cfg.z);
        lock.scale.set(cfg.sx, cfg.sy, cfg.sz);
        lock.rotation.z = cfg.rz;
        lock.castShadow = true;
        faceRig.add(lock);
      }

      // Sombrero grande blanco disco
      const hatMesh = createHatMesh(THREE, discoSuitMat, darkTrimMat, goldMat);
      hatMesh.position.set(0, 0.135, -0.015);
      hatMesh.rotation.x = -0.11;
      hatMesh.rotation.z = 0.035;
      faceRig.add(hatMesh);

      return headGroup;
    }

    /**
     * Constructor principal del asset modular San RomÃ¡ntico.
     * Escala real: 1 unidad = 1 metro (altura total ~1.88m con sombrero grande).
     */
export function createSanRomantico(THREE) {
      const root = new THREE.Group();
      root.name = 'SanRomantico_Asset';

      // Texturas procedurales autocontenidas
      const discoSuitTex = createDiscoSuitTexture(THREE);
      const bellBottomTex = createBellBottomTexture(THREE);
      const rosePetalTex = createRosePetalTexture(THREE);
      const hairTex = createHairTexture(THREE);

      // Materiales
      const discoSuitMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: discoSuitTex,
        roughness: 0.28,
        metalness: 0.18,
        emissive: new THREE.Color(0xdbeafe),
        emissiveIntensity: 0.12
      });

      const discoShirtMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        map: discoSuitTex,
        roughness: 0.42,
        metalness: 0.08,
        emissive: new THREE.Color(0xe2e8f0),
        emissiveIntensity: 0.08
      });

      const flarePantsMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: bellBottomTex,
        roughness: 0.34,
        metalness: 0.14,
        emissive: new THREE.Color(0xcbd5e1),
        emissiveIntensity: 0.08
      });

      const shoeMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.22,
        metalness: 0.24,
        emissive: new THREE.Color(0xe2e8f0),
        emissiveIntensity: 0.08
      });

      const darkTrimMat = new THREE.MeshStandardMaterial({
        color: 0x171923,
        roughness: 0.72,
        metalness: 0.1
      });

      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        roughness: 0.26,
        metalness: 0.82,
        emissive: new THREE.Color(0xf59e0b),
        emissiveIntensity: 0.2
      });

      const rosePetalMat = new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        map: rosePetalTex,
        roughness: 0.48,
        metalness: 0.05,
        emissive: new THREE.Color(0xbe123c),
        emissiveIntensity: 0.35
      });

      const roseLeafMat = new THREE.MeshStandardMaterial({
        color: 0x15803d,
        roughness: 0.75,
        metalness: 0.04
      });

      const skinMat = new THREE.MeshStandardMaterial({
        color: 0xdba07a,
        roughness: 0.65,
        metalness: 0.03
      });

      const cheekMat = new THREE.MeshStandardMaterial({
        color: 0xcf825b,
        roughness: 0.62,
        metalness: 0.03
      });

      const lipMat = new THREE.MeshStandardMaterial({
        color: 0xc78067,
        roughness: 0.56,
        metalness: 0.04
      });

      const hairMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        map: hairTex,
        roughness: 0.76,
        metalness: 0.06
      });

      const silverHairMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        map: hairTex,
        roughness: 0.68,
        metalness: 0.1
      });

      const eyeWhiteMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.2,
        metalness: 0.05
      });

      const irisMat = new THREE.MeshStandardMaterial({
        color: 0x451a03,
        roughness: 0.25,
        metalness: 0.1
      });

      // -----------------------------------------------------------------------
      // RIG JERÃRQUICO DEL PERSONAJE
      // -----------------------------------------------------------------------
      const characterRig = new THREE.Group();
      characterRig.name = 'SanRomantico_Rig';
      root.add(characterRig);

      // Cadera / Pelvis
      const hipsGroup = new THREE.Group();
      hipsGroup.name = 'Rig_Hips';
      hipsGroup.position.set(0, 0.86, 0);
      characterRig.add(hipsGroup);

      const pelvisMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.155, 0.15, 22),
        flarePantsMat
      );
      pelvisMesh.scale.set(1.12, 1, 0.82);
      pelvisMesh.castShadow = true;
      pelvisMesh.receiveShadow = true;
      hipsGroup.add(pelvisMesh);

      // CinturÃ³n negro disco con hebilla dorada esculpida
      const beltMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.149, 0.149, 0.042, 24),
        darkTrimMat
      );
      beltMesh.position.y = 0.062;
      beltMesh.scale.set(1.13, 1, 0.83);
      hipsGroup.add(beltMesh);

      const buckleFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.072, 0.052, 0.022),
        goldMat
      );
      buckleFrame.position.set(0, 0.062, 0.125);
      hipsGroup.add(buckleFrame);

      const buckleCenter = new THREE.Mesh(
        new THREE.BoxGeometry(0.044, 0.028, 0.024),
        darkTrimMat
      );
      buckleCenter.position.set(0, 0.062, 0.126);
      hipsGroup.add(buckleCenter);

      // Torso (saco disco blanco entallado)
      const torsoGroup = new THREE.Group();
      torsoGroup.name = 'Rig_Torso';
      torsoGroup.position.set(0, 0.08, 0);
      hipsGroup.add(torsoGroup);

      const chestMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.205, 0.148, 0.44, 24),
        discoSuitMat
      );
      chestMesh.position.y = 0.22;
      chestMesh.scale.set(1.15, 1, 0.72);
      chestMesh.castShadow = true;
      chestMesh.receiveShadow = true;
      torsoGroup.add(chestMesh);

      // FaldÃ³n inferior del saco abierto en V
      for (const side of [-1, 1]) {
        const jacketTail = new THREE.Mesh(
          new THREE.BoxGeometry(0.165, 0.18, 0.19),
          discoSuitMat
        );
        jacketTail.position.set(side * 0.095, -0.02, -0.005);
        jacketTail.rotation.z = side * -0.08;
        jacketTail.castShadow = true;
        torsoGroup.add(jacketTail);

        // Bolsillo con tapa y vivo negro
        const pocketFlap = new THREE.Mesh(
          new THREE.BoxGeometry(0.092, 0.026, 0.018),
          discoSuitMat
        );
        pocketFlap.position.set(side * 0.118, 0.055, 0.118);
        pocketFlap.rotation.y = side * 0.22;
        torsoGroup.add(pocketFlap);

        const pocketTrim = new THREE.Mesh(
          new THREE.BoxGeometry(0.094, 0.007, 0.019),
          darkTrimMat
        );
        pocketTrim.position.set(side * 0.118, 0.043, 0.119);
        pocketTrim.rotation.y = side * 0.22;
        torsoGroup.add(pocketTrim);
      }

      // Escote en V de la camisa disco + pecho visible + medallÃ³n dorado
      const shirtInsert = new THREE.Mesh(
        new THREE.ConeGeometry(0.098, 0.28, 4),
        discoShirtMat
      );
      shirtInsert.position.set(0, 0.30, 0.105);
      shirtInsert.rotation.x = Math.PI;
      shirtInsert.rotation.y = Math.PI * 0.25;
      shirtInsert.scale.set(1.1, 1, 0.38);
      torsoGroup.add(shirtInsert);

      const chestSkin = new THREE.Mesh(
        new THREE.ConeGeometry(0.052, 0.18, 4),
        skinMat
      );
      chestSkin.position.set(0, 0.355, 0.116);
      chestSkin.rotation.x = Math.PI;
      chestSkin.rotation.y = Math.PI * 0.25;
      chestSkin.scale.set(1.0, 1, 0.3);
      torsoGroup.add(chestSkin);

      // Cadena y medallÃ³n dorado
      const chainTorus = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.0045, 8, 24, Math.PI * 1.15),
        goldMat
      );
      chainTorus.position.set(0, 0.41, 0.105);
      chainTorus.rotation.z = Math.PI * 0.92;
      chainTorus.rotation.x = 0.25;
      torsoGroup.add(chainTorus);

      const medallion = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 0.006, 16),
        goldMat
      );
      medallion.position.set(0, 0.335, 0.132);
      medallion.rotation.x = Math.PI * 0.5;
      torsoGroup.add(medallion);

      // Solapas anchas estilo disco 70s + cuello de camisa puntiagudo
      for (const side of [-1, 1]) {
        const lapel = new THREE.Mesh(
          new THREE.BoxGeometry(0.088, 0.27, 0.024),
          discoSuitMat
        );
        lapel.position.set(side * 0.082, 0.305, 0.132);
        lapel.rotation.z = side * -0.34;
        lapel.rotation.y = side * 0.22;
        lapel.castShadow = true;
        torsoGroup.add(lapel);

        // Cuello de camisa disco puntiagudo sobre la solapa
        const collarTip = new THREE.Mesh(
          new THREE.ConeGeometry(0.048, 0.115, 4),
          discoShirtMat
        );
        collarTip.position.set(side * 0.095, 0.41, 0.118);
        collarTip.rotation.z = side * 2.45;
        collarTip.rotation.x = 0.22;
        collarTip.scale.set(1.1, 1, 0.28);
        torsoGroup.add(collarTip);
      }

      // Botones dorados del saco
      for (let i = 0; i < 2; i++) {
        const btn = new THREE.Mesh(
          new THREE.CylinderGeometry(0.013, 0.013, 0.01, 14),
          goldMat
        );
        btn.position.set(0.012, 0.155 - i * 0.075, 0.134);
        btn.rotation.x = Math.PI * 0.5;
        torsoGroup.add(btn);
      }

      // Rosa roja multi-pÃ©talo prendida en la solapa izquierda
      const roseMesh = createRoseMesh(THREE, rosePetalMat, roseLeafMat);
      roseMesh.position.set(0.105, 0.345, 0.152);
      roseMesh.rotation.y = 0.22;
      roseMesh.rotation.z = -0.16;
      torsoGroup.add(roseMesh);

      // Hombreras estructuradas
      for (const side of [-1, 1]) {
        const shoulderPad = new THREE.Mesh(
          new THREE.SphereGeometry(0.078, 16, 14),
          discoSuitMat
        );
        shoulderPad.position.set(side * 0.225, 0.415, 0);
        shoulderPad.scale.set(1.1, 0.85, 0.95);
        shoulderPad.castShadow = true;
        torsoGroup.add(shoulderPad);
      }

      // -----------------------------------------------------------------------
      // CABEZA DETALLADA Y SOMBRERO GRANDE BLANCO
      // -----------------------------------------------------------------------
      const headGroup = createDetailedHead(THREE, {
        skinMat,
        cheekMat,
        lipMat,
        hairMat,
        silverHairMat,
        eyeWhiteMat,
        irisMat,
        darkTrimMat,
        discoSuitMat,
        goldMat
      });
      headGroup.position.set(0, 0.44, 0);
      torsoGroup.add(headGroup);

      // -----------------------------------------------------------------------
      // BRAZOS ARTICULADOS CON PUÃ‘OS, GEMELOS, 5 DEDOS Y ANILLO DE ORO
      // -----------------------------------------------------------------------
      function createArm(side) {
        const shoulderPivot = new THREE.Group();
        shoulderPivot.name = side < 0 ? 'Rig_ArmLeft' : 'Rig_ArmRight';
        shoulderPivot.position.set(side * 0.245, 0.40, 0);

        const upperArm = new THREE.Mesh(
          new THREE.CylinderGeometry(0.056, 0.048, 0.28, 16),
          discoSuitMat
        );
        upperArm.position.y = -0.14;
        upperArm.castShadow = true;
        shoulderPivot.add(upperArm);

        const elbowPivot = new THREE.Group();
        elbowPivot.position.set(0, -0.28, 0);
        shoulderPivot.add(elbowPivot);

        const elbowJoint = new THREE.Mesh(
          new THREE.SphereGeometry(0.048, 12, 12),
          discoSuitMat
        );
        elbowPivot.add(elbowJoint);

        const forearm = new THREE.Mesh(
          new THREE.CylinderGeometry(0.047, 0.042, 0.24, 16),
          discoSuitMat
        );
        forearm.position.y = -0.12;
        forearm.castShadow = true;
        elbowPivot.add(forearm);

        // PuÃ±o de camisa blanca y gemelo dorado
        const cuff = new THREE.Mesh(
          new THREE.CylinderGeometry(0.044, 0.044, 0.036, 16),
          discoShirtMat
        );
        cuff.position.y = -0.245;
        elbowPivot.add(cuff);

        const cufflink = new THREE.Mesh(
          new THREE.SphereGeometry(0.009, 10, 10),
          goldMat
        );
        cufflink.position.set(side * 0.044, -0.245, 0);
        elbowPivot.add(cufflink);

        // Mano con palma y 5 dedos individuales
        const handGroup = new THREE.Group();
        handGroup.position.set(0, -0.28, 0);
        elbowPivot.add(handGroup);

        const palm = new THREE.Mesh(
          new THREE.BoxGeometry(0.056, 0.068, 0.028),
          skinMat
        );
        palm.position.y = -0.022;
        palm.castShadow = true;
        handGroup.add(palm);

        // 4 dedos principales
        for (let f = 0; f < 4; f++) {
          const fx = (f - 1.5) * 0.0145;
          const fLen = f === 1 || f === 2 ? 0.046 : 0.038;
          const finger = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.0062, fLen, 4, 8),
            skinMat
          );
          finger.position.set(fx, -0.062 - fLen * 0.35, 0.004);
          finger.rotation.x = 0.14;
          handGroup.add(finger);

          // Anillo de oro en el dedo anular derecho
          if (side > 0 && f === 2) {
            const ring = new THREE.Mesh(
              new THREE.TorusGeometry(0.0074, 0.0024, 6, 12),
              goldMat
            );
            ring.position.set(fx, -0.068, 0.004);
            ring.rotation.x = Math.PI * 0.5;
            handGroup.add(ring);
          }
        }

        // Pulgar
        const thumb = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.0072, 0.032, 4, 8),
          skinMat
        );
        thumb.position.set(-side * 0.034, -0.032, 0.014);
        thumb.rotation.z = side * 0.58;
        thumb.rotation.x = 0.25;
        handGroup.add(thumb);

        return { shoulderPivot, elbowPivot };
      }

      const leftArm = createArm(-1);
      const rightArm = createArm(1);
      torsoGroup.add(leftArm.shoulderPivot);
      torsoGroup.add(rightArm.shoulderPivot);

      // -----------------------------------------------------------------------
      // PIERNAS CON PANTALONES ACAMPANADOS A RAYAS NEGRAS Y ZAPATOS DISCO
      // -----------------------------------------------------------------------
      function createLeg(side) {
        const hipPivot = new THREE.Group();
        hipPivot.name = side < 0 ? 'Rig_LegLeft' : 'Rig_LegRight';
        hipPivot.position.set(side * 0.102, -0.04, 0);

        const thigh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.086, 0.068, 0.40, 22),
          flarePantsMat
        );
        thigh.position.y = -0.20;
        thigh.castShadow = true;
        thigh.receiveShadow = true;
        hipPivot.add(thigh);

        const kneePivot = new THREE.Group();
        kneePivot.position.set(0, -0.40, 0);
        hipPivot.add(kneePivot);

        const kneeJoint = new THREE.Mesh(
          new THREE.SphereGeometry(0.068, 14, 14),
          flarePantsMat
        );
        kneePivot.add(kneeJoint);

        // Pantorrilla acampanada (bell-bottom pronunciado estilo disco 70s)
        const flareCalf = new THREE.Mesh(
          new THREE.CylinderGeometry(0.066, 0.155, 0.39, 26),
          flarePantsMat
        );
        flareCalf.position.y = -0.195;
        flareCalf.castShadow = true;
        flareCalf.receiveShadow = true;
        kneePivot.add(flareCalf);

        // Vivo oscuro inferior de la campana
        const hemRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.152, 0.006, 8, 28),
          darkTrimMat
        );
        hemRing.rotation.x = Math.PI * 0.5;
        hemRing.position.y = -0.388;
        kneePivot.add(hemRing);

        // Zapato de charol blanco con plataforma/tacÃ³n disco
        const footGroup = new THREE.Group();
        footGroup.position.set(0, -0.395, 0.032);
        kneePivot.add(footGroup);

        const shoeBody = new THREE.Mesh(
          new THREE.BoxGeometry(0.094, 0.052, 0.215),
          shoeMat
        );
        shoeBody.position.set(0, 0.022, 0.02);
        shoeBody.castShadow = true;
        footGroup.add(shoeBody);

        const shoeToe = new THREE.Mesh(
          new THREE.SphereGeometry(0.046, 14, 10),
          shoeMat
        );
        shoeToe.position.set(0, 0.018, 0.122);
        shoeToe.scale.set(1.02, 0.52, 1.15);
        shoeToe.castShadow = true;
        footGroup.add(shoeToe);

        const sole = new THREE.Mesh(
          new THREE.BoxGeometry(0.098, 0.018, 0.238),
          darkTrimMat
        );
        sole.position.set(0, -0.006, 0.03);
        footGroup.add(sole);

        const heel = new THREE.Mesh(
          new THREE.BoxGeometry(0.088, 0.036, 0.072),
          darkTrimMat
        );
        heel.position.set(0, -0.014, -0.056);
        footGroup.add(heel);

        return { hipPivot, kneePivot };
      }

      const leftLeg = createLeg(-1);
      const rightLeg = createLeg(1);
      hipsGroup.add(leftLeg.hipPivot);
      hipsGroup.add(rightLeg.hipPivot);

      // Luz de acento propia (controlada Ãºnicamente por setNightMode)
      const accentLight = new THREE.PointLight(0xffe4ec, 1.9, 5.5, 1.8);
      accentLight.position.set(0, 1.48, 0.65);
      root.add(accentLight);

      // -----------------------------------------------------------------------
      // FÃSICAS, COLISIONADORES Y DESNIVELES EMBEBIDOS
      // -----------------------------------------------------------------------
      const colliders = [
        {
          id: 'san_romantico_body',
          type: 'cylinder',
          x: 0,
          y: 0.94,
          z: 0,
          radius: 0.38,
          height: 1.88,
          label: 'San RomÃ¡ntico (Cuerpo y Sombrero)'
        }
      ];

      const heightZones = [
        {
          id: 'san_romantico_footprint',
          type: 'ground',
          shape: 'cylinder',
          x: 0,
          z: 0,
          radius: 0.46,
          walkableHeight: 0.0,
          label: 'Base de apoyo San RomÃ¡ntico'
        }
      ];

      // Metadatos en la raÃ­z para motores que recorren userData.physics
      root.userData.physics = {
        collider: 'cylinder',
        radius: 0.38,
        height: 1.88,
        walkableHeight: 0.0,
        isCharacter: true
      };

      function getGroundHeightAt(x, z) {
        const dist = Math.hypot(x, z);
        if (dist <= 0.46) return 0.0;
        return 0.0;
      }

      // -----------------------------------------------------------------------
      // HOOK DE ILUMINACIÃ“N NOCTURNA Y TOGGLE DE LABIOS
      // -----------------------------------------------------------------------
      function setNightMode(isNight, intensity = 1) {
        const k = isNight ? Math.max(0.2, intensity) : 0;
        discoSuitMat.emissiveIntensity = isNight ? 0.16 * k : 0.04;
        discoShirtMat.emissiveIntensity = isNight ? 0.12 * k : 0.03;
        flarePantsMat.emissiveIntensity = isNight ? 0.1 * k : 0.02;
        shoeMat.emissiveIntensity = isNight ? 0.12 * k : 0.03;
        goldMat.emissiveIntensity = isNight ? 0.28 * k : 0.08;
        rosePetalMat.emissiveIntensity = isNight ? 0.44 * k : 0.15;
        accentLight.intensity = isNight ? 1.9 * k : 0.25;
      }

      function setLipsVisible(visible) {
        if (headGroup.userData.lipsGroup) {
          headGroup.userData.lipsGroup.visible = Boolean(visible);
        }
      }

      // -----------------------------------------------------------------------
      // ANIMACIONES PROCEDURALES (idle, walk, pose)
      // -----------------------------------------------------------------------
      let currentAnim = 'idle';
      let animTime = 0;

      function setAnimation(name) {
        if (name === 'idle' || name === 'walk' || name === 'pose') {
          currentAnim = name;
        }
      }

      function update(dt) {
        const safeDt = Math.min(dt, 0.05);
        animTime += safeDt;

        if (currentAnim === 'idle') {
          const groove = animTime * 2.6;
          hipsGroup.position.y = 0.86 + Math.abs(Math.sin(groove)) * 0.018;
          hipsGroup.rotation.y = Math.sin(groove * 0.5) * 0.09;
          hipsGroup.rotation.z = Math.sin(groove * 0.5) * 0.03;

          torsoGroup.rotation.y = Math.sin(groove * 0.5 + 0.4) * 0.07;
          torsoGroup.rotation.x = Math.sin(groove) * 0.02;

          headGroup.rotation.y = Math.sin(groove * 0.5 - 0.3) * 0.11;
          headGroup.rotation.z = Math.sin(groove * 0.5) * 0.045;
          headGroup.rotation.x = Math.sin(groove) * 0.03;

          // Mano izquierda en la cadera con actitud galÃ¡n, derecha relajada con groove
          leftArm.shoulderPivot.rotation.set(0.12, 0, -0.42);
          leftArm.elbowPivot.rotation.set(-0.35, 0, 0.82);

          rightArm.shoulderPivot.rotation.set(Math.sin(groove) * 0.12, 0, 0.14);
          rightArm.elbowPivot.rotation.set(-0.24 - Math.sin(groove) * 0.08, 0, 0);

          leftLeg.hipPivot.rotation.set(0.03, 0, -0.05);
          leftLeg.kneePivot.rotation.set(0.04, 0, 0);
          rightLeg.hipPivot.rotation.set(-0.04, 0, 0.05);
          rightLeg.kneePivot.rotation.set(0.03, 0, 0);
        } else if (currentAnim === 'walk') {
          const stride = animTime * 5.2;
          const swing = Math.sin(stride);
          const opp = Math.sin(stride + Math.PI);

          hipsGroup.position.y = 0.86 + Math.abs(Math.cos(stride)) * 0.036;
          hipsGroup.rotation.y = swing * 0.12;
          hipsGroup.rotation.z = swing * 0.035;

          torsoGroup.rotation.y = -swing * 0.14;
          torsoGroup.rotation.x = 0.05;

          headGroup.rotation.y = swing * 0.08;
          headGroup.rotation.z = -swing * 0.03;
          headGroup.rotation.x = -0.03;

          leftLeg.hipPivot.rotation.set(swing * 0.52, 0, -0.02);
          leftLeg.kneePivot.rotation.set(Math.max(0, -swing) * 0.62, 0, 0);

          rightLeg.hipPivot.rotation.set(opp * 0.52, 0, 0.02);
          rightLeg.kneePivot.rotation.set(Math.max(0, -opp) * 0.62, 0, 0);

          leftArm.shoulderPivot.rotation.set(opp * 0.46, 0, -0.1);
          leftArm.elbowPivot.rotation.set(-0.22 - Math.max(0, opp) * 0.3, 0, 0);

          rightArm.shoulderPivot.rotation.set(swing * 0.46, 0, 0.1);
          rightArm.elbowPivot.rotation.set(-0.22 - Math.max(0, swing) * 0.3, 0, 0);
        } else if (currentAnim === 'pose') {
          const breathe = animTime * 2.0;
          hipsGroup.position.y = 0.855 + Math.sin(breathe) * 0.008;
          hipsGroup.rotation.y = -0.22;
          hipsGroup.rotation.z = 0.05;

          torsoGroup.rotation.y = 0.24;
          torsoGroup.rotation.x = -0.05;

          headGroup.rotation.y = 0.06 + Math.sin(breathe * 0.7) * 0.05;
          headGroup.rotation.z = -0.06;
          headGroup.rotation.x = -0.05;

          // Brazo derecho seÃ±alando al estilo Fiebre de SÃ¡bado por la Noche
          rightArm.shoulderPivot.rotation.set(-2.35, -0.2, 0.48 + Math.sin(breathe) * 0.05);
          rightArm.elbowPivot.rotation.set(-0.22, 0, 0);

          // Brazo izquierdo firme en la cintura
          leftArm.shoulderPivot.rotation.set(0.14, 0, -0.52);
          leftArm.elbowPivot.rotation.set(-0.42, 0, 0.96);

          leftLeg.hipPivot.rotation.set(-0.1, 0, -0.11);
          leftLeg.kneePivot.rotation.set(0.08, 0, 0);
          rightLeg.hipPivot.rotation.set(0.16, 0, 0.1);
          rightLeg.kneePivot.rotation.set(0.14, 0, 0);
        }
      }

      // Estado inicial
      setNightMode(true, 1);

      return {
        group: root,
        colliders,
        heightZones,
        getGroundHeightAt,
        setNightMode,
        setLipsVisible,
        update,
        setAnimation
      };
    }

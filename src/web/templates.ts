interface LayoutOptions {
  title: string;
  body: string;
}

function baseLayout(options: LayoutOptions): string {
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${options.title}</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" integrity="sha384-QWTKZyjpPEjISv5WaRU9OFeRpok6YctnYmDr5pNlyT2bRjXh0JMhjY6hW+ALEwIH" crossorigin="anonymous">
  </head>
  <body class="bg-light">
    ${options.body}
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js" integrity="sha384-YvpcrYf0tY3lHB60NNkmXc5s9fDVZLESaAA55NDzOxhy9GkcIdslK1eN7N6jIeHz" crossorigin="anonymous"></script>
  </body>
</html>`;
}

export function loginPage(error?: string): string {
  return baseLayout({
    title: "Rules Extractor - Login",
    body: `<div class="container py-5">
      <div class="row justify-content-center">
        <div class="col-12 col-md-6 col-lg-4">
          <div class="card shadow-sm">
            <div class="card-body p-4">
              <h1 class="h4 mb-3">Panel Rules Extractor</h1>
              <p class="text-muted small">Inicia sesion para acceder al panel de control.</p>
              ${error ? `<div class="alert alert-danger py-2">${error}</div>` : ""}
              <form method="post" action="/login" class="d-grid gap-3">
                <div>
                  <label class="form-label" for="username">Usuario</label>
                  <input class="form-control" id="username" name="username" required />
                </div>
                <div>
                  <label class="form-label" for="password">Contrasena</label>
                  <input class="form-control" id="password" name="password" type="password" required />
                </div>
                <button class="btn btn-primary" type="submit">Entrar</button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>`
  });
}

export function dashboardPage(username: string): string {
  return baseLayout({
    title: "Rules Extractor - Dashboard",
    body: `<nav class="navbar navbar-expand-lg bg-white border-bottom">
      <div class="container-fluid">
        <span class="navbar-brand fw-semibold">Rules Extractor</span>
        <div class="d-flex gap-2 align-items-center">
          <span class="badge text-bg-secondary">${username}</span>
          <form method="post" action="/logout">
            <button class="btn btn-outline-danger btn-sm" type="submit">Salir</button>
          </form>
        </div>
      </div>
    </nav>

    <main class="container py-4">
      <div class="row g-3 mb-3" id="statusCards"></div>

      <div id="processingNotice" class="mb-3"></div>

      <div class="card mb-3 shadow-sm">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h2 class="h6 mb-0">Progreso de cola</h2>
            <span id="progressText" class="small text-muted">0/0</span>
          </div>
          <div class="progress" role="progressbar" aria-label="Progreso de jobs" aria-valuemin="0" aria-valuemax="100">
            <div id="jobsProgressBar" class="progress-bar" style="width: 0%">0%</div>
          </div>
          <div id="lastRefresh" class="small text-muted mt-2">Ultima actualizacion: -</div>
        </div>
      </div>

      <div class="card mb-3 shadow-sm">
        <div class="card-body">
          <h2 class="h5">Lanzar crawl</h2>
          <form id="crawlForm" class="row g-2">
            <div class="col-12 col-md-6">
              <input class="form-control" name="baseUrl" placeholder="https://example.com" required />
            </div>
            <div class="col-6 col-md-2">
              <input class="form-control" name="maxDepth" type="number" min="0" value="2" />
            </div>
            <div class="col-6 col-md-2">
              <input class="form-control" name="maxPages" type="number" min="1" value="25" />
            </div>
            <div class="col-12 col-md-2 d-grid">
              <button class="btn btn-primary" id="runCrawl" type="submit">Crear jobs</button>
            </div>
          </form>
          <div id="crawlResult" class="small mt-2 text-muted"></div>
        </div>
      </div>

      <div class="row g-3 mb-3">
        <div class="col-12 col-md-6 d-grid">
          <button class="btn btn-outline-primary" id="runWorker">Ejecutar worker (1 pasada)</button>
        </div>
        <div class="col-12 col-md-6 d-grid">
          <button class="btn btn-outline-success" id="runProcessor">Ejecutar processor (1 pasada)</button>
        </div>
      </div>
      <div class="row g-3 mb-3">
        <div class="col-12 d-grid">
          <button class="btn btn-dark" id="runAll">Procesar todo automatico (worker + processor)</button>
        </div>
      </div>
      <div id="actionsResult" class="small mb-3 text-muted"></div>

      <div class="card mb-3 shadow-sm">
        <div class="card-body">
          <h2 class="h5">Jobs en proceso</h2>
          <div id="runningJobs" class="small text-muted">Cargando...</div>
        </div>
      </div>

      <div class="card shadow-sm">
        <div class="card-body">
          <h2 class="h5">Reglas guardadas (ultimas 50)</h2>
          <div class="table-responsive">
            <table class="table table-sm align-middle" id="rulesTable">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Scope</th>
                  <th>Producto/Categoria</th>
                  <th>URL</th>
                  <th>Condicion</th>
                  <th>Accion</th>
                  <th>Conf.</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody></tbody>
            </table>
          </div>
        </div>
      </div>
    </main>

    <script>
      const statusCards = document.getElementById('statusCards');
      const runningJobs = document.getElementById('runningJobs');
      const rulesTableBody = document.querySelector('#rulesTable tbody');
      const crawlForm = document.getElementById('crawlForm');
      const crawlResult = document.getElementById('crawlResult');
      const actionsResult = document.getElementById('actionsResult');
      const processingNotice = document.getElementById('processingNotice');
      const progressText = document.getElementById('progressText');
      const jobsProgressBar = document.getElementById('jobsProgressBar');
      const lastRefresh = document.getElementById('lastRefresh');
      const ACTIVE_BATCH_KEY = 'rulesExtractorActiveBatchJobIds';

      let activeBatchJobIds = [];
      let pipelineActive = false;
      try {
        const raw = localStorage.getItem(ACTIVE_BATCH_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            activeBatchJobIds = parsed.filter((id) => typeof id === 'string');
          }
        }
      } catch {
        activeBatchJobIds = [];
      }

      function setButtonBusy(buttonId, busy, busyLabel) {
        const button = document.getElementById(buttonId);
        if (!button) return;
        if (!button.dataset.defaultLabel) {
          button.dataset.defaultLabel = button.textContent;
        }
        button.disabled = busy;
        button.textContent = busy ? busyLabel : button.dataset.defaultLabel;
      }

      async function fetchJson(url, options) {
        const requestOptions = Object.assign({
          credentials: 'same-origin',
          cache: 'no-store'
        }, options || {});
        const response = await fetch(url, requestOptions);
        if (response.status === 401) {
          window.location.href = '/login';
          throw new Error('Sesion expirada. Vuelve a iniciar sesion.');
        }
        if (!response.ok) {
          throw new Error(await response.text());
        }
        return response.json();
      }

      function renderStatus(data) {
        const items = [
          ['Pending', data.pending.length, 'warning'],
          ['Running', data.running.length, 'info'],
          ['Done', data.done.length, 'success'],
          ['Error', data.error.length, 'danger']
        ];

        statusCards.innerHTML = items.map(([label, count, color]) => 
          '<div class="col-6 col-lg-3"><div class="card border-' + color + '"><div class="card-body"><div class="small text-muted">' + label + '</div><div class="h4 mb-0">' + count + '</div></div></div></div>'
        ).join('');

        const runningList = data.running.length > 0 ? data.running.map((job) => '<li>' + job + '</li>').join('') : '<li>Sin jobs en running</li>';
        runningJobs.innerHTML = '<ul class="mb-0">' + runningList + '</ul>';

        const pendingSet = new Set(data.pending);
        const runningSet = new Set(data.running);
        const doneSet = new Set(data.done);
        const errorSet = new Set(data.error);

        const usingBatch = activeBatchJobIds.length > 0;
        let total = 0;
        let completed = 0;
        let runningCount = 0;

        if (usingBatch) {
          for (const jobId of activeBatchJobIds) {
            if (pendingSet.has(jobId) || runningSet.has(jobId) || doneSet.has(jobId) || errorSet.has(jobId)) {
              total += 1;
            }
            if (doneSet.has(jobId) || errorSet.has(jobId)) {
              completed += 1;
            }
            if (runningSet.has(jobId)) {
              runningCount += 1;
            }
          }
        }

        if (!usingBatch || total === 0) {
          total = data.pending.length + data.running.length + data.done.length + data.error.length;
          completed = data.done.length + data.error.length;
          runningCount = data.running.length;
        }

        const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

        progressText.textContent = completed + '/' + total;
        jobsProgressBar.style.width = percentage + '%';
        jobsProgressBar.textContent = percentage + '%';
        jobsProgressBar.className = 'progress-bar ' + (runningCount > 0 ? 'progress-bar-striped progress-bar-animated bg-info' : 'bg-success');

        if (runningCount > 0 || pipelineActive) {
          processingNotice.innerHTML = '<div class="alert alert-info d-flex align-items-center gap-2 mb-0"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span><div>Procesamiento en curso. Jobs running: <strong>' + runningCount + '</strong>. El panel se actualiza cada 5 segundos.</div></div>';
        } else {
          processingNotice.innerHTML = usingBatch && total > 0
            ? '<div class="alert alert-secondary mb-0">Mostrando progreso del ultimo lote creado desde este navegador.</div>'
            : '<div class="alert alert-secondary mb-0">Mostrando progreso global acumulado.</div>';
        }

        lastRefresh.textContent = 'Ultima actualizacion: ' + new Date().toLocaleTimeString();
      }

      function renderRules(rules) {
        const recent = rules.slice(0, 50);
        const escapeHtml = (text) => String(text ?? '')
          .replaceAll('&', '&amp;')
          .replaceAll('<', '&lt;')
          .replaceAll('>', '&gt;');

        rulesTableBody.innerHTML = recent.map((rule) => 
          '<tr>' +
            '<td><span class="badge text-bg-secondary">' + escapeHtml(rule.rule_type ?? '-') + '</span></td>' +
            '<td>' + escapeHtml(rule.scope ?? '-') + '</td>' +
            '<td class="text-break">' + escapeHtml(rule.product_name ?? rule.category ?? '-') + '</td>' +
            '<td class="text-break">' + escapeHtml(rule.source_url ?? '-') + '</td>' +
            '<td class="text-break">' + escapeHtml(rule.condition ?? '-') + '</td>' +
            '<td class="text-break">' + escapeHtml(rule.action ?? '-') + '</td>' +
            '<td>' + (typeof rule.confidence === 'number' ? rule.confidence.toFixed(2) : '-') + '</td>' +
            '<td>' + (rule.created_at ? new Date(rule.created_at).toLocaleString() : '-') + '</td>' +
          '</tr>'
        ).join('');
      }

      async function refreshPanel() {
        try {
          const [jobs, rules, pipeline] = await Promise.all([
            fetchJson('/jobs'),
            fetchJson('/rules'),
            fetchJson('/pipeline/status')
          ]);
          pipelineActive = !!pipeline.active;
          renderStatus(jobs);
          renderRules(rules);

          if (pipelineActive) {
            actionsResult.textContent = 'RunAll activo -> passes: ' + pipeline.worker.passes + ', handled: ' + pipeline.worker.handled + ', failed: ' + pipeline.worker.failed;
            setButtonBusy('runAll', true, 'Procesando todo...');
          } else {
            setButtonBusy('runAll', false, 'Procesando todo...');
            if (pipeline.finishedAt) {
              actionsResult.textContent = 'RunAll completado -> handled: ' + pipeline.worker.handled + ', failed: ' + pipeline.worker.failed + ', pending: ' + pipeline.worker.pendingAfter + ' | processor jobs: ' + pipeline.processor.processedJobs + ', inserted: ' + pipeline.processor.insertedRules;
            }
          }
        } catch (error) {
          actionsResult.textContent = 'Error refrescando panel: ' + error.message;
        }
      }

      crawlForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const formData = new FormData(crawlForm);
        const payload = {
          baseUrl: String(formData.get('baseUrl')),
          maxDepth: Number(formData.get('maxDepth')),
          maxPages: Number(formData.get('maxPages'))
        };

        try {
          setButtonBusy('runCrawl', true, 'Creando jobs...');
          const result = await fetchJson('/crawl', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          activeBatchJobIds = Array.isArray(result.createdJobIds) ? result.createdJobIds : [];
          localStorage.setItem(ACTIVE_BATCH_KEY, JSON.stringify(activeBatchJobIds));
          crawlResult.textContent = 'Crawl lanzado. Pages: ' + result.crawledPages + ', chunks: ' + result.totalChunks + ', jobs: ' + result.createdJobs;
          await refreshPanel();
        } catch (error) {
          crawlResult.textContent = 'Error en crawl: ' + error.message;
        } finally {
          setButtonBusy('runCrawl', false, 'Creando jobs...');
        }
      });

      document.getElementById('runWorker').addEventListener('click', async () => {
        try {
          setButtonBusy('runWorker', true, 'Ejecutando worker...');
          const result = await fetchJson('/workers/run-once', { method: 'POST' });
          actionsResult.textContent = 'Worker -> handled: ' + result.handled + ', failed: ' + result.failed;
          await refreshPanel();
        } catch (error) {
          actionsResult.textContent = 'Error worker: ' + error.message;
        } finally {
          setButtonBusy('runWorker', false, 'Ejecutando worker...');
        }
      });

      document.getElementById('runProcessor').addEventListener('click', async () => {
        try {
          setButtonBusy('runProcessor', true, 'Ejecutando processor...');
          const result = await fetchJson('/processor/run-once', { method: 'POST' });
          actionsResult.textContent = 'Processor -> jobs: ' + result.processedJobs + ', inserted rules: ' + result.insertedRules;
          await refreshPanel();
        } catch (error) {
          actionsResult.textContent = 'Error processor: ' + error.message;
        } finally {
          setButtonBusy('runProcessor', false, 'Ejecutando processor...');
        }
      });

      document.getElementById('runAll').addEventListener('click', async () => {
        try {
          setButtonBusy('runAll', true, 'Procesando todo...');
          const result = await fetchJson('/pipeline/run-all', { method: 'POST' });
          if (result.started) {
            actionsResult.textContent = 'RunAll lanzado en segundo plano. Puedes seguir viendo el progreso en vivo.';
          } else {
            actionsResult.textContent = 'Ya habia un RunAll en ejecucion. Se sigue monitorizando.';
          }
          await refreshPanel();
        } catch (error) {
          actionsResult.textContent = 'Error run-all: ' + error.message;
        }
      });

      refreshPanel();
      setInterval(refreshPanel, 5000);
    </script>`
  });
}

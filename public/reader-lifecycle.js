// Adapt the vendor's PDF task without modifying its bundled code.
(function () {
  if (!window.FLIPBOOK || FLIPBOOK.Main.prototype.documentLifecycleInstalled) return;
  var prototype = FLIPBOOK.Main.prototype;
  prototype.documentLifecycleInstalled = true;
  var init = prototype.initPdf;
  prototype.initPdf = function () {
    var main = this;
    if (main.disposed) return;
    var engine = window.pdfjsLib;
    if (!engine) return init.apply(main, arguments);
    function failure() {
      if (main.disposed) return;
      var root = main.wrapper && main.wrapper[0];
      if (root) root.setAttribute('data-reader-error', 'true');
      window.dispatchEvent(new CustomEvent('reader:error', { detail: main }));
      if (window.parent !== window) window.parent.postMessage({ type: 'sharebility:error' }, '*');
    }
    function guarded(promise) {
      return { then: function (callback) {
        return Promise.resolve(promise).then(function (value) {
          if (!main.disposed) return callback(value);
        }).catch(failure);
      } };
    }
    var original = engine.getDocument;
    engine.getDocument = function () {
      var task = original.apply(engine, arguments);
      main.cancelDocument = function () {
        main.disposed = true;
        try { Promise.resolve(task.destroy ? task.destroy() : main.pdfDocument && main.pdfDocument.destroy()).catch(function () {}); } catch (_) {}
      };
      return { then: function (callback) {
        return Promise.resolve(task.promise || task).then(function (pdf) {
          if (main.disposed) { if (pdf.destroy) pdf.destroy(); return; }
          var getPage = pdf.getPage;
          if (getPage) pdf.getPage = function () {
            return guarded(getPage.apply(pdf, arguments).then(function (page) {
              if (!page.documentLifecycleInstalled) {
                page.documentLifecycleInstalled = true;
                var render = page.render;
                page.render = function () {
                  var rendering = render.apply(page, arguments);
                  var result = guarded(rendering.promise || rendering);
                  return { promise: result, then: result.then, cancel: function () { if (rendering.cancel) rendering.cancel(); } };
                };
              }
              return page;
            }));
          };
          return callback(pdf);
        }).catch(failure);
      } };
    };
    try { return init.apply(main, arguments); }
    finally { engine.getDocument = original; }
  };
})();
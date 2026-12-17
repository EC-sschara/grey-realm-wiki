setTimeout(function () {
      if (document.body && document.body.classList.contains('is-booting')) {
        document.body.classList.remove('is-booting');
      }
    }, 18000);

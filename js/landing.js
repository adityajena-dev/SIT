/* ========================================================
   SIT — CUSTOMER LANDING PAGE
======================================================== */

const SIT_LANDING = (() => {
  "use strict";

  const $ = (id) => document.getElementById(id);


  function getShopId() {
    const params = new URLSearchParams(
      window.location.search
    );

    return params.get("shop");
  }


  function showNotFound(message) {
  const landingPage = document.querySelector(".landing-page");
  const errorSection = $("landing-not-found");

  if (landingPage) {
    landingPage.hidden = true;
  }

  if (errorSection) {
    errorSection.hidden = false;
  }

  if ($("landing-error-message")) {
    $("landing-error-message").textContent =
      message ||
      "We could not find the shop requested by this QR code.";
  }

  if (window.lucide) {
    lucide.createIcons();
  }
}


  function renderShop(profile) {
    if (!profile) {
      showNotFound();
      return;
    }

    const shopName =
      profile.shopName || "Local Shop";

    const address =
      profile.address || "Local Market";


    if ($("landing-shop-name")) {
      $("landing-shop-name").textContent =
        shopName;
    }

    if ($("landing-shop-address")) {
      $("landing-shop-address").textContent =
        address;
    }
  }


  function startOrdering() {
    const shopId = getShopId();

    if (!shopId) {
      showNotFound(
        "This storefront link does not contain a shop ID."
      );
      return;
    }

    window.location.href =
      `shop.html?shop=${encodeURIComponent(shopId)}`;
  }


  function bindEvents() {
    $("btn-start-ordering")?.addEventListener(
      "click",
      startOrdering
    );
  }


  function init() {
    const shopId = getShopId();

    bindEvents();

    if (!shopId) {
      showNotFound(
        "This storefront link is missing a shop ID."
      );
      return;
    }

    const profile =
      SIT_DATA.getShopById(shopId);

    if (!profile) {
      showNotFound(
        `Could not find the shop registered with ID "${shopId}".`
      );
      return;
    }

    renderShop(profile);
  }


  return {
    init
  };

})();
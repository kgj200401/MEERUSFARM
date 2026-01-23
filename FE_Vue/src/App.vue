<template>
  <div class="shell">
    <!-- Left Sidebar -->
    <aside class="sidebar">
      <div class="brand">
        <div class="logo">🌿</div>
        <div class="title">SmartFram</div>
      </div>

      <nav class="nav">
        <RouterLink class="item" to="/" active-class="active">
          <span class="icon">🟢</span>
          <span>Dashboard</span>
        </RouterLink>

        <RouterLink class="item" to="/robot" active-class="active">
          <span class="icon">🤖</span>
          <span>Robot</span>
        </RouterLink>

        <RouterLink class="item" to="/farm" active-class="active">
          <span class="icon">🌱</span>
          <span>Farm</span>
        </RouterLink>

        <RouterLink class="item" to="/report" active-class="active">
          <span class="icon">🧾</span>
          <span>Report</span>
        </RouterLink>

        <RouterLink class="item" to="/faq" active-class="active">
          <span class="icon">❓</span>
          <span>FAQ</span>
        </RouterLink>

        <RouterLink class="item" to="/settings" active-class="active">
          <span class="icon">⚙️</span>
          <span>Settings</span>
        </RouterLink>
      </nav>

      <button class="signout" @click="onSignOut">Sign Out</button>
    </aside>

    <!-- Right Main -->
    <section class="main">
      <!-- ✅ 상단 헤더(2번째 이미지처럼) -->
      <header class="topHeader">
        <div class="headerLeft"></div>

        <div class="headerCenter">
          <div class="searchPill">
            <span class="searchIcon">🔎</span>
            <input class="searchInput" placeholder="Search" />
          </div>
        </div>

        <div class="headerRight">
          <button class="iconBtn" title="Notifications">🔔</button>
          <div class="profile">
            <div class="avatar">🧑🏻</div>
            <div class="meta">
              <div class="name">Mushfiq</div>
              <div class="role">Admin</div>
            </div>
          </div>
        </div>
      </header>

      <!-- ✅ RouterView가 "꽉 차게" -->
      <main class="content">
        <RouterView />
      </main>
    </section>
  </div>
</template>

<script setup lang="ts">
function onSignOut() {
  console.log("sign out");
}
</script>

<style scoped>
/* ===========================
   ✅ 전체 레이아웃 "꽉 차게"
   (PC에서 깨지는 가장 큰 원인: #app max-width/center)
   =========================== */
.shell {
  height: 100vh;
  width: 100vw;
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  background: #f5f7fb;
}

/* ===========================
   Sidebar
   =========================== */
.sidebar {
  background: #ffffff;
  border-right: 1px solid #eef0f6;
  padding: 22px 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 6px 12px;
}
.logo {
  width: 42px;
  height: 42px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  background: #e9f7ef;
  border: 1px solid #d1fae5;
}
.title {
  font-weight: 900;
  font-size: 18px;
  color: #0f172a;
}

.nav {
  display: grid;
  gap: 8px;
  padding: 6px 4px;
}

.item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 12px;
  border-radius: 14px;
  text-decoration: none;
  color: #64748b;
  font-weight: 800;
}

.item:hover {
  background: #f7f8fc;
}

.item.active {
  background: #0f4c3a;
  color: #ffffff;
}

.icon {
  width: 22px;
  display: inline-flex;
  justify-content: center;
}

.signout {
  margin-top: auto;
  padding: 12px 12px;
  border-radius: 14px;
  border: 1px solid #eef0f6;
  background: #fff;
  font-weight: 900;
  cursor: pointer;
}
.signout:hover {
  background: #f7f8fc;
}

/* ===========================
   Main
   =========================== */
.main {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

/* 2번째 이미지처럼 상단에 얇은 헤더 */
.topHeader {
  height: 72px;
  padding: 0 22px;
  display: grid;
  grid-template-columns: 1fr minmax(280px, 520px) 1fr;
  align-items: center;
}

.headerCenter {
  display: flex;
  justify-content: center;
}

.searchPill {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 999px;
  border: 1px solid #e6e8ef;
  background: #ffffff;
}

.searchInput {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  font-size: 14px;
}

.headerRight {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 14px;
}

.iconBtn {
  width: 40px;
  height: 40px;
  border-radius: 14px;
  border: 1px solid #e6e8ef;
  background: #ffffff;
  cursor: pointer;
}

.profile {
  display: flex;
  align-items: center;
  gap: 10px;
}

.avatar {
  width: 38px;
  height: 38px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  background: #ffffff;
  border: 1px solid #e6e8ef;
}

.meta {
  display: grid;
  line-height: 1.15;
}

.name {
  font-weight: 900;
  font-size: 13px;
  color: #0f172a;
}
.role {
  font-weight: 800;
  font-size: 12px;
  color: #64748b;
}

/* ✅ DashboardView가 padding 24px로 이미 내부 레이아웃 잡으니까
   content는 "꽉 차게"만 하고 스크롤만 제공 */
.content {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

/* ===========================
   Mobile: Sidebar 상단으로
   =========================== */
@media (max-width: 980px) {
  .shell {
    grid-template-columns: 1fr;
    height: auto;
    min-height: 100vh;
  }

  .sidebar {
    border-right: none;
    border-bottom: 1px solid #eef0f6;
  }

  .topHeader {
    grid-template-columns: 1fr;
    height: auto;
    padding: 12px 18px;
    gap: 12px;
  }

  .headerRight {
    justify-content: space-between;
  }
}
</style>

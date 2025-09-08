import { WidgetConfig } from "@medusajs/admin-sdk";

const CustomLogin = () => {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        marginBottom: "16px",
        gap: "8px",
      }}
    >
      <img
        src="https://i.imgur.com/g9b2p9g.png"
        alt="Logo de BikeStore"
        width="80"
      />
      <h2 style={{ color: "white", fontFamily: "sans-serif" }}>
        Bienvenido al panel de administración de BikeStore.
      </h2>
    </div>
  );
};

export const config: WidgetConfig = {
  zone: "login.after",
};

export default CustomLogin;

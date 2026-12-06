"use client";

import React, { useEffect } from "react";
import Link from "next/link";

import { DockNavbar } from "@/site/layout/navbar/DockNavbar";

import styles from "./not-found.module.css";

export function NotFoundView() {
  useEffect(() => {
    document.title = "404 › Abyss";
  }, []);

  return (
    <div className={styles.page}>
      <DockNavbar />

      <main id="main-content" className={styles.content}>
        <h1 className={styles.code}>404</h1>
        <p className={styles.message}>Page not found.</p>

        <div className={styles.actions}>
          <Link href="/collection" className={styles.primaryButton}>
            Collection
          </Link>
          <Link href="/" className={styles.secondaryButton}>
            Home
          </Link>
        </div>
      </main>
    </div>
  );
}

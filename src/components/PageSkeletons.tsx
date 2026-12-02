import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

function SkeletonBox({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse bg-pine/10 border border-pine/10 ${className}`}
      aria-hidden="true"
    />
  );
}

export function HomeSkeleton() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <div className="border-b border-pine/15">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7 space-y-6">
                <SkeletonBox className="h-7 w-52" />
                <SkeletonBox className="h-14 w-full max-w-xl" />
                <SkeletonBox className="h-14 w-4/5 max-w-lg" />
                <SkeletonBox className="h-20 w-full max-w-xl" />
                <div className="flex gap-4 pt-2">
                  <SkeletonBox className="h-12 w-56" />
                  <SkeletonBox className="h-12 w-40" />
                </div>
              </div>
              <div className="lg:col-span-5">
                <div className="paper-card p-3 sm:p-4">
                  <SkeletonBox className="aspect-[3/4] w-full" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <SkeletonBox className="h-8 w-64 mb-8" />
          <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-7 overflow-hidden">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="space-y-4 w-[82vw] max-w-[320px] shrink-0 sm:w-auto sm:max-w-none sm:shrink"
              >
                <SkeletonBox className="aspect-square w-full rounded-2xl" />
                <div className="flex flex-col items-center space-y-2">
                  <SkeletonBox className="h-5 w-40" />
                  <SkeletonBox className="h-4 w-24" />
                  <SkeletonBox className="h-4 w-28" />
                </div>
                <SkeletonBox className="h-12 w-full rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function OrderSkeleton() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-3xl space-y-3">
            <SkeletonBox className="h-6 w-52" />
            <SkeletonBox className="h-10 w-80 sm:w-96" />
            <SkeletonBox className="h-12 w-full" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-6">
              {[0, 1, 2].map((i) => (
                <div key={i} className="paper-card p-6 space-y-4">
                  <SkeletonBox className="h-6 w-48" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <SkeletonBox className="h-24 w-full" />
                    <SkeletonBox className="h-24 w-full" />
                  </div>
                </div>
              ))}
            </div>
            <div className="lg:col-span-4">
              <div className="paper-card p-6 space-y-4">
                <SkeletonBox className="h-7 w-40" />
                <SkeletonBox className="h-32 w-full" />
                <SkeletonBox className="h-12 w-full" />
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function TrackSkeleton() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl mx-auto text-center space-y-3 flex flex-col items-center">
            <SkeletonBox className="h-6 w-44" />
            <SkeletonBox className="h-10 w-72 sm:w-96" />
            <SkeletonBox className="h-12 w-full" />
          </div>
          <div className="max-w-3xl mx-auto paper-card p-8 space-y-4">
            <SkeletonBox className="h-12 w-full" />
            <SkeletonBox className="h-11 w-44" />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function BlogIndexSkeleton() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl space-y-4">
            <SkeletonBox className="h-6 w-40" />
            <SkeletonBox className="h-12 w-full max-w-2xl" />
            <SkeletonBox className="h-14 w-full max-w-xl" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="paper-card overflow-hidden">
                <SkeletonBox className="aspect-[16/10] w-full" />
                <div className="p-6 space-y-3">
                  <SkeletonBox className="h-4 w-44" />
                  <SkeletonBox className="h-7 w-full" />
                  <SkeletonBox className="h-12 w-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function BlogDetailSkeleton() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 py-10 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <SkeletonBox className="h-4 w-56" />
          <div className="space-y-4">
            <SkeletonBox className="h-6 w-32" />
            <SkeletonBox className="h-12 w-full" />
            <SkeletonBox className="h-4 w-64" />
          </div>
          <SkeletonBox className="aspect-[16/10] w-full" />
          <div className="paper-card p-6 sm:p-10 space-y-4">
            <SkeletonBox className="h-20 w-full" />
            <SkeletonBox className="h-32 w-full" />
            <SkeletonBox className="h-32 w-full" />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function AdminSkeleton() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <SkeletonBox className="h-5 w-40" />
              <SkeletonBox className="h-9 w-72" />
            </div>
            <SkeletonBox className="h-10 w-36" />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="paper-card p-5 space-y-2">
                <SkeletonBox className="h-4 w-24" />
                <SkeletonBox className="h-8 w-20" />
              </div>
            ))}
          </div>
          <div className="paper-card p-6 space-y-4">
            {[0, 1, 2, 3, 4].map((i) => (
              <SkeletonBox key={i} className="h-14 w-full" />
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

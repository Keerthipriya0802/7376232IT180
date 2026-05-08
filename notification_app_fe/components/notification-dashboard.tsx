"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Slider,
  Stack,
  Typography
} from "@mui/material";
import type { CampusNotification, NotificationType } from "@/lib/notifications";
import { getTopPriorityNotifications, sortNotificationsByRecency } from "@/lib/priority";

type ViewMode = "all" | "priority";
type StatusFilter = "all" | "new" | "viewed";
type TypeFilter = "All" | NotificationType;

interface NotificationDashboardProps {
  mode: ViewMode;
  notifications: CampusNotification[];
  initialError?: string | null;
}

const TYPE_ORDER: TypeFilter[] = ["All", "Placement", "Result", "Event"];

function getStorageKey(mode: ViewMode) {
  return `campus-notifications-viewed-${mode}`;
}

function readViewedIds(mode: ViewMode): string[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(getStorageKey(mode));
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
}

function saveViewedIds(mode: ViewMode, viewedIds: string[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(getStorageKey(mode), JSON.stringify(viewedIds));
}

function formatTimestamp(timestamp: string) {
  const parsed = new Date(timestamp.replace(" ", "T"));

  if (Number.isNaN(parsed.getTime())) {
    return timestamp;
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(parsed);
}

function getTypeColor(type: NotificationType) {
  switch (type) {
    case "Placement":
      return "success";
    case "Result":
      return "warning";
    default:
      return "info";
  }
}

async function logClientEvent(level: "debug" | "info" | "warn" | "error" | "fatal", message: string) {
  try {
    await fetch("/api/log", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        stack: "frontend",
        level,
        package: "component",
        message
      })
    });
  } catch {
    // Intentionally ignored. Logging must never break the UI.
  }
}

export default function NotificationDashboard({
  mode,
  notifications,
  initialError = null
}: NotificationDashboardProps) {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [topN, setTopN] = useState<number>(10);
  const [viewedIds, setViewedIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const storedViewedIds = readViewedIds(mode);
    setViewedIds(storedViewedIds);
    setHydrated(true);
    void logClientEvent("info", `${mode} dashboard opened with ${notifications.length} notifications loaded`);
  }, [mode, notifications.length]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    saveViewedIds(mode, viewedIds);
  }, [hydrated, mode, viewedIds]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    void logClientEvent("debug", `${mode} dashboard filter updated: type=${typeFilter}, status=${statusFilter}, topN=${topN}`);
  }, [hydrated, mode, statusFilter, topN, typeFilter]);

  const viewedLookup = useMemo(() => new Set(viewedIds), [viewedIds]);
  const unreadNotifications = notifications.filter((notification) => !viewedLookup.has(notification.ID));
  const viewedNotifications = notifications.filter((notification) => viewedLookup.has(notification.ID));

  const filteredBase = notifications.filter((notification) => {
    if (typeFilter !== "All" && notification.Type !== typeFilter) {
      return false;
    }

    if (mode === "priority") {
      return !viewedLookup.has(notification.ID);
    }

    if (statusFilter === "new") {
      return !viewedLookup.has(notification.ID);
    }

    if (statusFilter === "viewed") {
      return viewedLookup.has(notification.ID);
    }

    return true;
  });

  const displayedNotifications =
    mode === "priority" ? getTopPriorityNotifications(filteredBase, topN) : sortNotificationsByRecency(filteredBase);

  const highlightedCount = mode === "priority" ? displayedNotifications.length : unreadNotifications.length;
  const headerTitle = mode === "priority" ? "Priority Inbox" : "All Notifications";
  const headerSubtitle =
    mode === "priority"
      ? "Top unread notifications ranked by type weight and recency."
      : "Full feed with viewed-state tracking and type filtering.";

  const markViewed = (notification: CampusNotification) => {
    if (viewedLookup.has(notification.ID)) {
      return;
    }

    const nextViewedIds = [notification.ID, ...viewedIds];
    setViewedIds(nextViewedIds);
    void logClientEvent("info", `notification marked as viewed: ${notification.ID}`);
  };

  const markAllViewed = () => {
    const nextViewedIds = Array.from(new Set([...viewedIds, ...notifications.map((notification) => notification.ID)]));
    setViewedIds(nextViewedIds);
    void logClientEvent("info", `bulk view action completed for ${notifications.length} notifications`);
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top left, rgba(31, 94, 255, 0.14), transparent 34%), linear-gradient(180deg, #f6f9ff 0%, #eef3fb 100%)",
        py: { xs: 2, md: 4 }
      }}
    >
      <Container maxWidth="xl">
        <Stack spacing={3}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, md: 3 },
              borderRadius: 4,
              background:
                "linear-gradient(135deg, rgba(16, 33, 58, 0.98) 0%, rgba(31, 94, 255, 0.92) 48%, rgba(255, 140, 66, 0.9) 100%)",
              color: "common.white"
            }}
          >
            <Stack spacing={2}>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                justifyContent="space-between"
                alignItems={{ xs: "flex-start", sm: "center" }}
                spacing={2}
              >
                <Box>
                  <Chip
                    label={mode === "priority" ? "Priority Inbox" : "Notification Feed"}
                    size="small"
                    sx={{ mb: 1, bgcolor: "rgba(255,255,255,0.16)", color: "inherit" }}
                  />
                  <Typography variant="h3" component="h1" sx={{ lineHeight: 1.05 }}>
                    {headerTitle}
                  </Typography>
                  <Typography variant="body1" sx={{ mt: 1, maxWidth: 760, color: "rgba(255,255,255,0.85)" }}>
                    {headerSubtitle}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Button
                    component={Link}
                    href="/"
                    variant={mode === "all" ? "contained" : "outlined"}
                    sx={{
                      borderColor: "rgba(255,255,255,0.55)",
                      color: mode === "all" ? "primary.main" : "common.white",
                      bgcolor: mode === "all" ? "common.white" : "transparent"
                    }}
                  >
                    All Notifications
                  </Button>
                  <Button
                    component={Link}
                    href="/priority"
                    variant={mode === "priority" ? "contained" : "outlined"}
                    sx={{
                      borderColor: "rgba(255,255,255,0.55)",
                      color: mode === "priority" ? "primary.main" : "common.white",
                      bgcolor: mode === "priority" ? "common.white" : "transparent"
                    }}
                  >
                    Priority Inbox
                  </Button>
                </Stack>
              </Stack>

              {initialError ? (
                <Alert severity="error" sx={{ bgcolor: "rgba(255,255,255,0.96)" }}>
                  {initialError}
                </Alert>
              ) : null}

              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ height: "100%", bgcolor: "rgba(255,255,255,0.96)" }}>
                    <CardContent>
                      <Typography variant="overline" color="text.secondary">
                        Total
                      </Typography>
                      <Typography variant="h4">{notifications.length}</Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ height: "100%", bgcolor: "rgba(255,255,255,0.96)" }}>
                    <CardContent>
                      <Typography variant="overline" color="text.secondary">
                        Unread
                      </Typography>
                      <Typography variant="h4">{unreadNotifications.length}</Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ height: "100%", bgcolor: "rgba(255,255,255,0.96)" }}>
                    <CardContent>
                      <Typography variant="overline" color="text.secondary">
                        Viewed
                      </Typography>
                      <Typography variant="h4">{viewedNotifications.length}</Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ height: "100%", bgcolor: "rgba(255,255,255,0.96)" }}>
                    <CardContent>
                      <Typography variant="overline" color="text.secondary">
                        Highlighted
                      </Typography>
                      <Typography variant="h4">
                        {mode === "priority" ? `${highlightedCount} / ${topN}` : highlightedCount}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            </Stack>
          </Paper>

          <Paper sx={{ p: { xs: 2, md: 3 }, borderRadius: 4 }}>
            <Stack spacing={2}>
              <Stack
                direction={{ xs: "column", md: "row" }}
                alignItems={{ xs: "stretch", md: "center" }}
                justifyContent="space-between"
                spacing={2}
              >
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <FormControl size="small" sx={{ minWidth: 170 }}>
                    <InputLabel id="type-filter-label">Type</InputLabel>
                    <Select
                      labelId="type-filter-label"
                      label="Type"
                      value={typeFilter}
                      onChange={(event) => setTypeFilter(event.target.value as TypeFilter)}
                    >
                      {TYPE_ORDER.map((option) => (
                        <MenuItem key={option} value={option}>
                          {option}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  {mode === "all" ? (
                    <FormControl size="small" sx={{ minWidth: 170 }}>
                      <InputLabel id="status-filter-label">Viewed state</InputLabel>
                      <Select
                        labelId="status-filter-label"
                        label="Viewed state"
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
                      >
                        <MenuItem value="all">All</MenuItem>
                        <MenuItem value="new">New only</MenuItem>
                        <MenuItem value="viewed">Viewed only</MenuItem>
                      </Select>
                    </FormControl>
                  ) : null}
                </Stack>

                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                  {mode === "priority" ? (
                    <Box sx={{ minWidth: { xs: 240, md: 280 }, px: 1 }}>
                      <Typography variant="caption" color="text.secondary">
                        Top N
                      </Typography>
                      <Slider
                        value={topN}
                        onChange={(_, value) => setTopN(Array.isArray(value) ? value[0] : value)}
                        min={1}
                        max={20}
                        step={1}
                        valueLabelDisplay="auto"
                      />
                    </Box>
                  ) : null}

                  <Button variant="outlined" onClick={markAllViewed}>
                    Mark all viewed
                  </Button>
                </Stack>
              </Stack>

              <Divider />

              {displayedNotifications.length === 0 ? (
                <Paper
                  variant="outlined"
                  sx={{
                    p: 4,
                    textAlign: "center",
                    borderStyle: "dashed",
                    bgcolor: "rgba(31, 94, 255, 0.03)"
                  }}
                >
                  <Typography variant="h6" gutterBottom>
                    No notifications match the current filters.
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Try widening the type filter or clearing the viewed-state filter.
                  </Typography>
                </Paper>
              ) : (
                <Stack spacing={2}>
                  {displayedNotifications.map((notification) => {
                    const isViewed = viewedLookup.has(notification.ID);

                    return (
                      <Card
                        key={notification.ID}
                        variant="outlined"
                        sx={{
                          borderColor: isViewed ? "rgba(16, 33, 58, 0.12)" : "rgba(31, 94, 255, 0.48)",
                          background: isViewed ? "rgba(255,255,255,0.8)" : "linear-gradient(135deg, rgba(31, 94, 255, 0.08), rgba(255, 140, 66, 0.08))",
                          cursor: "pointer",
                          transition: "transform 150ms ease, box-shadow 150ms ease",
                          "&:hover": {
                            transform: "translateY(-2px)",
                            boxShadow: "0 18px 35px rgba(16, 33, 58, 0.12)"
                          }
                        }}
                        onClick={() => markViewed(notification)}
                      >
                        <CardContent>
                          <Stack
                            direction={{ xs: "column", sm: "row" }}
                            justifyContent="space-between"
                            alignItems={{ xs: "flex-start", sm: "center" }}
                            spacing={2}
                          >
                            <Box sx={{ flex: 1 }}>
                              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
                                <Chip label={notification.Type} color={getTypeColor(notification.Type)} size="small" />
                                <Chip
                                  label={isViewed ? "Viewed" : "New"}
                                  size="small"
                                  variant={isViewed ? "outlined" : "filled"}
                                  color={isViewed ? "default" : "secondary"}
                                />
                              </Stack>
                              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                {notification.Message}
                              </Typography>
                              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                {notification.ID}
                              </Typography>
                            </Box>

                            <Box sx={{ minWidth: { xs: "auto", sm: 220 }, textAlign: { xs: "left", sm: "right" } }}>
                              <Typography variant="body2" color="text.secondary">
                                {formatTimestamp(notification.Timestamp)}
                              </Typography>
                            </Box>
                          </Stack>
                        </CardContent>
                      </Card>
                    );
                  })}
                </Stack>
              )}
            </Stack>
          </Paper>
        </Stack>
      </Container>
    </Box>
  );
}

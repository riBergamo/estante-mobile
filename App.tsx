import { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { loadWorks, saveWorks } from "./src/storage/worksStorage";
import { Work, WorkStatus, WorkType } from "./src/types/work";

type TypeFilter = WorkType | "all";
type StatusFilter = WorkStatus | "all";
type SelectTarget = "typeFilter" | "type" | null;

const typeOptions: { label: string; value: WorkType }[] = [
  { label: "Livro", value: "book" },
  { label: "Mangá", value: "manga" },
  { label: "Filme", value: "movie" },
  { label: "Série", value: "series" },
  { label: "Anime", value: "anime" },
  { label: "Jogo", value: "game" },
  { label: "Outro", value: "other" },
];

const statusOptions: { label: string; value: WorkStatus }[] = [
  { label: "Quero ver/ler", value: "planned" },
  { label: "Em andamento", value: "in_progress" },
  { label: "Pausado", value: "paused" },
  { label: "Finalizado", value: "completed" },
];

const typeFilterOptions: { label: string; value: TypeFilter }[] = [
  { label: "Todos", value: "all" },
  ...typeOptions,
];

const statusFilterOptions: { label: string; value: StatusFilter }[] = [
  { label: "Todos", value: "all" },
  ...statusOptions,
];

const typeLabels = Object.fromEntries(
  typeOptions.map((option) => [option.value, option.label])
) as Record<WorkType, string>;

const statusLabels = Object.fromEntries(
  statusOptions.map((option) => [option.value, option.label])
) as Record<WorkStatus, string>;

function isEpisodeBased(type: WorkType) {
  return type === "series" || type === "anime";
}

function getProgressLabel(type: WorkType) {
  if (type === "book") return "Pagina";
  if (type === "manga") return "Capitulo";
  if (type === "movie") return "Minuto";
  if (type === "game") return "Horas";
  return "Progresso";
}

function getProgressNumbers(progressText: string) {
  return progressText.match(/\d+/g) || [];
}

function getProgressNumber(progressText: string) {
  return getProgressNumbers(progressText)[0] || "";
}

function formatProgress(type: WorkType, value: string, seasonValue = "") {
  const number = getProgressNumber(value);
  if (!number) return "";

  if (isEpisodeBased(type)) {
    const season = getProgressNumber(seasonValue) || "1";
    return `T${season} ${"\u00B7"} E${number}`;
  }

  if (type === "game") return `${number} horas jogadas`;

  return `${getProgressLabel(type)} ${number}`;
}

function normalizeProgressText(progressText: string) {
  return progressText
    .replace(/Ã¢â‚¬Â¢/g, "\u00B7")
    .replace(/â€¢/g, "\u00B7")
    .replace(/ - /g, " \u00B7 ");
}


function canQuickUpdateProgress(type: WorkType) {
  return type === "book" || type === "manga";
}
export default function App() {
  const [works, setWorks] = useState<Work[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [favoriteFilter, setFavoriteFilter] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<WorkType>("book");
  const [status, setStatus] = useState<WorkStatus>("in_progress");
  const [imageUri, setImageUri] = useState("");
  const [description, setDescription] = useState("");
  const [progress, setProgress] = useState("");
  const [seasonProgress, setSeasonProgress] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [selectTarget, setSelectTarget] = useState<SelectTarget>(null);
  const [selectedWorkId, setSelectedWorkId] = useState<string | null>(null);

  useEffect(() => {
    loadWorks().then(setWorks);
  }, []);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const visibleWorks = works
    .filter((work) => typeFilter === "all" || work.type === typeFilter)
    .filter((work) => statusFilter === "all" || work.status === statusFilter)
    .filter((work) => !favoriteFilter || work.isFavorite)
    .filter((work) => {
      const searchableText = [
        work.title,
        work.description,
        work.progress,
        typeLabels[work.type],
        statusLabels[work.status],
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(normalizedSearch);
    });
  const selectedWork =
    works.find((work) => work.id === selectedWorkId) || null;

  const emptyTitle =
    works.length === 0 ? "Nenhuma obra por aqui ainda." : "Nada encontrado.";
  const emptyMessage =
    works.length === 0
      ? "Adicione uma capa, escreva uma descrição curta e marque onde você parou."
      : "Tente ajustar a busca, o tipo ou o status.";

  const selectTitle = selectTarget === "typeFilter" ? "Escolher tipo" : "Tipo da obra";
  const selectOptions = selectTarget === "typeFilter" ? typeFilterOptions : typeOptions;
  const progressLabel = getProgressLabel(type);
  const progressPreview = formatProgress(type, progress, seasonProgress);

  function isSelectedOption(value: TypeFilter) {
    if (selectTarget === "typeFilter") return typeFilter === value;
    if (selectTarget === "type") return type === value;
    return false;
  }

  function chooseOption(value: TypeFilter) {
    if (selectTarget === "typeFilter") setTypeFilter(value);
    if (selectTarget === "type" && value !== "all") setType(value as WorkType);
    setSelectTarget(null);
  }

  function updateProgressValue(value: string) {
    setProgress(getProgressNumber(value));
  }

  function changeProgress(amount: number) {
    const currentProgress = Number(progress || 0);
    const nextProgress = Math.max(0, currentProgress + amount);

    setProgress(nextProgress === 0 ? "" : String(nextProgress));
  }

  function updateSeasonValue(value: string) {
    setSeasonProgress(getProgressNumber(value));
  }

  function changeSeasonProgress(amount: number) {
    const currentProgress = Number(seasonProgress || 0);
    const nextProgress = Math.max(0, currentProgress + amount);

    setSeasonProgress(nextProgress === 0 ? "" : String(nextProgress));
  }

  function clearForm() {
    setTitle("");
    setType("book");
    setStatus("in_progress");
    setImageUri("");
    setDescription("");
    setProgress("");
    setSeasonProgress("");
    setEditingId(null);
    setSelectTarget(null);
    setIsFormVisible(false);
  }

  function startAdding() {
    clearForm();
    setIsFormVisible(true);
  }

  function startEditing(work: Work) {
    setEditingId(work.id);
    setTitle(work.title);
    setType(work.type);
    setStatus(work.status);
    setImageUri(work.imageUri);
    setDescription(work.description);
    if (isEpisodeBased(work.type)) {
      const progressNumbers = getProgressNumbers(work.progress);
      setSeasonProgress(progressNumbers[0] || "");
      setProgress(progressNumbers[1] || "");
    } else {
      setSeasonProgress("");
      setProgress(getProgressNumber(work.progress));
    }
    setSelectTarget(null);
    setIsFormVisible(true);
  }

  function closeDetails() {
    setSelectedWorkId(null);
  }

  function editSelectedWork() {
    if (!selectedWork) return;

    closeDetails();
    startEditing(selectedWork);
  }

  async function changeSelectedProgress(amount: number) {
    if (!selectedWork || !canQuickUpdateProgress(selectedWork.type)) return;

    const currentProgress = Number(getProgressNumber(selectedWork.progress) || 0);
    const nextProgress = Math.max(0, currentProgress + amount);
    const formattedProgress =
      nextProgress === 0 ? "" : formatProgress(selectedWork.type, String(nextProgress));
    const now = new Date().toISOString();

    const nextWorks = works.map((work) =>
      work.id === selectedWork.id
        ? {
            ...work,
            progress: formattedProgress,
            updatedAt: now,
          }
        : work
    );

    setWorks(nextWorks);
    await saveWorks(nextWorks);
  }

  async function removeWork(id: string) {
    const nextWorks = works.filter((work) => work.id !== id);
    setWorks(nextWorks);
    await saveWorks(nextWorks);
    if (editingId === id) clearForm();
  }

  async function toggleFavorite(id: string) {
    const now = new Date().toISOString();
    const nextWorks = works.map((work) =>
      work.id === id
        ? {
            ...work,
            isFavorite: !work.isFavorite,
            updatedAt: now,
          }
        : work
    );

    setWorks(nextWorks);
    await saveWorks(nextWorks);
  }

  function confirmRemoveWork() {
    if (!editingId) return;

    Alert.alert("Remover obra", "Essa obra vai sair da sua estante.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Remover",
        style: "destructive",
        onPress: () => removeWork(editingId),
      },
    ]);
  }

  function confirmRemoveSelectedWork() {
    if (!selectedWork) return;

    Alert.alert("Remover obra", "Essa obra vai sair da sua estante.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Remover",
        style: "destructive",
        onPress: () => {
          removeWork(selectedWork.id);
          closeDetails();
        },
      },
    ]);
  }

  async function pickCoverImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [2, 3],
      quality: 0.8,
    });

    if (!result.canceled) setImageUri(result.assets[0].uri);
  }

  async function saveWork() {
    if (!title.trim()) return;

    const now = new Date().toISOString();
    const formattedProgress = formatProgress(type, progress, seasonProgress);

    if (editingId) {
      const nextWorks = works.map((work) =>
        work.id === editingId
          ? {
              ...work,
              title: title.trim(),
              type,
              status,
              imageUri,
      isFavorite: false,
              description: description.trim(),
              progress: formattedProgress,
              updatedAt: now,
            }
          : work
      );

      setWorks(nextWorks);
      await saveWorks(nextWorks);
      clearForm();
      return;
    }

    const newWork: Work = {
      id: String(Date.now()),
      title: title.trim(),
      type,
      status,
      imageUri,
      isFavorite: false,
      description: description.trim(),
      progress: formattedProgress,
      createdAt: now,
      updatedAt: now,
    };

    const nextWorks = [newWork, ...works];
    setWorks(nextWorks);
    await saveWorks(nextWorks);
    clearForm();
  }

  return (
    <SafeAreaView style={styles.screen}>
      <FlatList
        data={visibleWorks}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <Text style={styles.title}>Estante</Text>
              <Text style={styles.subtitle}>
                Sua biblioteca de obras em andamento, guardadas do seu jeito.
              </Text>
            </View>

            <Pressable style={styles.button} onPress={startAdding}>
              <Text style={styles.buttonText}>Adicionar obra</Text>
            </Pressable>

            <View style={styles.controls}>
              <Text style={styles.controlLabel}>Buscar</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Título, descrição ou progresso"
                placeholderTextColor="#686b73"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />

              <Text style={styles.controlLabel}>Tipo</Text>
              <Pressable
                style={styles.selectField}
                onPress={() => setSelectTarget("typeFilter")}
              >
                <Text style={styles.selectText}>
                  {typeFilter === "all" ? "Todos" : typeLabels[typeFilter]}
                </Text>
                <Text style={styles.selectArrow}>⌄</Text>
              </Pressable>

              <Text style={styles.controlLabel}>Status</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.statusRow}
              >
                {statusFilterOptions.map((option) => (
                  <Pressable
                    key={option.value}
                    style={[
                      styles.statusButton,
                      statusFilter === option.value && styles.statusButtonActive,
                    ]}
                    onPress={() => setStatusFilter(option.value)}
                  >
                    <Text
                      style={[
                        styles.statusButtonText,
                        statusFilter === option.value &&
                          styles.statusButtonTextActive,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Pressable
                style={[
                  styles.favoriteFilterButton,
                  favoriteFilter && styles.favoriteFilterButtonActive,
                ]}
                onPress={() => setFavoriteFilter((current) => !current)}
              >
                <Text
                  style={[
                    styles.favoriteFilterText,
                    favoriteFilter && styles.favoriteFilterTextActive,
                  ]}
                >
                  {favoriteFilter ? "â˜… Mostrando favoritos" : "â˜† Ver favoritos"}
                </Text>
              </Pressable>
            </View>

            <View style={styles.libraryHeader}>
              <Text style={styles.libraryTitle}>Biblioteca</Text>
              <Text style={styles.resultCount}>
                {visibleWorks.length}{" "}
                {visibleWorks.length === 1 ? "obra" : "obras"}
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>{emptyTitle}</Text>
            <Text style={styles.emptyMessage}>{emptyMessage}</Text>
            {works.length === 0 ? (
              <Pressable style={styles.emptyButton} onPress={startAdding}>
                <Text style={styles.buttonText}>Adicionar primeira obra</Text>
              </Pressable>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Pressable onPress={() => setSelectedWorkId(item.id)}>
              <View style={styles.cover}>
                {item.imageUri ? (
                  <Image
                    source={{ uri: item.imageUri }}
                    style={styles.coverImage}
                  />
                ) : (
                  <Text style={styles.coverText} numberOfLines={3}>
                    {item.title}
                  </Text>
                )}
                {item.isFavorite ? (
                  <View style={styles.cardFavoriteBadge}>
                    <Text style={styles.cardFavoriteText}>â˜…</Text>
                  </View>
                ) : null}
              </View>

              <Text style={styles.cardTitle} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={styles.cardMeta} numberOfLines={1}>
                {typeLabels[item.type]} • {statusLabels[item.status]}
              </Text>
              <Text style={styles.cardProgress} numberOfLines={1}>
                {normalizeProgressText(item.progress) || " "}
              </Text>
            </Pressable>
          </View>
        )}
      />

      <Modal
        animationType="slide"
        visible={selectedWork !== null}
        onRequestClose={closeDetails}
      >
        <SafeAreaView style={styles.detailScreen}>
          {selectedWork ? (
            <ScrollView contentContainerStyle={styles.detailContent}>
              <View style={styles.detailHeader}>
                <Pressable style={styles.backButton} onPress={closeDetails}>
                  <Text style={styles.backButtonText}>‹ Voltar</Text>
                </Pressable>
                <Text style={styles.detailPageTitle}>Detalhes</Text>
              </View>

              <View style={styles.detailCover}>
                {selectedWork.imageUri ? (
                  <Image
                    source={{ uri: selectedWork.imageUri }}
                    style={styles.detailCoverImage}
                  />
                ) : (
                  <Text style={styles.detailCoverText} numberOfLines={3}>
                    {selectedWork.title}
                  </Text>
                )}
              </View>

              <View>
                <Text style={styles.detailTitle}>{selectedWork.title}</Text>
                <Text style={styles.detailMeta}>
                  {typeLabels[selectedWork.type]} •{" "}
                  {statusLabels[selectedWork.status]}
                </Text>
              </View>

              {selectedWork.description ? (
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Descrição</Text>
                  <Text style={styles.detailText}>
                    {selectedWork.description}
                  </Text>
                </View>
              ) : null}

              {selectedWork.progress && !canQuickUpdateProgress(selectedWork.type) ? (
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Onde você está</Text>
                  <Text style={styles.detailText}>{normalizeProgressText(selectedWork.progress)}</Text>
                </View>
              ) : null}


              {canQuickUpdateProgress(selectedWork.type) ? (
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>onde voce esta</Text>
                  <View style={styles.detailProgressRow}>
                    <Pressable
                      style={styles.detailProgressButton}
                      onPress={() => changeSelectedProgress(-1)}
                    >
                      <Text style={styles.detailProgressButtonText}>-</Text>
                    </Pressable>

                    <View style={styles.detailProgressValue}>
                      <Text style={styles.detailProgressNumber}>
                        {getProgressLabel(selectedWork.type).toLowerCase()}{" "}
                        {getProgressNumber(selectedWork.progress) || "0"}
                      </Text>
                    </View>

                    <Pressable
                      style={styles.detailProgressButton}
                      onPress={() => changeSelectedProgress(1)}
                    >
                      <Text style={styles.detailProgressButtonText}>+</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
              <View style={styles.detailActions}>
                <Pressable style={styles.button} onPress={editSelectedWork}>
                  <Text style={styles.buttonText}>Editar obra</Text>
                </Pressable>

                <Pressable
                  style={styles.dangerButton}
                  onPress={confirmRemoveSelectedWork}
                >
                  <Text style={styles.dangerButtonText}>Remover obra</Text>
                </Pressable>
              </View>
            </ScrollView>
          ) : null}
        </SafeAreaView>
      </Modal>

      <Modal
        animationType="slide"
        visible={isFormVisible}
        statusBarTranslucent={false}
        navigationBarTranslucent
        onRequestClose={clearForm}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalKeyboard}
        >
          <View style={styles.modalBackdrop}>
            <ScrollView
              contentContainerStyle={styles.modalScrollContent}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.modalSheet}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>
                    {editingId ? "Editar obra" : "Adicionar obra"}
                  </Text>
                  <Pressable style={styles.closeButton} onPress={clearForm}>
                    <Text style={styles.closeButtonText}>×</Text>
                  </Pressable>
                </View>

                <View style={styles.form}>
                  <TextInput
                    style={styles.input}
                    placeholder="Título"
                    placeholderTextColor="#8d8a84"
                    value={title}
                    onChangeText={setTitle}
                  />

                  <Pressable
                    style={styles.coverPicker}
                    onPress={pickCoverImage}
                  >
                    {imageUri ? (
                      <Image
                        source={{ uri: imageUri }}
                        style={styles.coverPreview}
                      />
                    ) : (
                      <Text style={styles.coverPickerText}>Escolher capa</Text>
                    )}
                  </Pressable>

                  {imageUri ? (
                    <Pressable
                      style={styles.secondaryButton}
                      onPress={() => setImageUri("")}
                    >
                      <Text style={styles.secondaryButtonText}>
                        Remover capa
                      </Text>
                    </Pressable>
                  ) : null}

                  <View style={styles.optionGroup}>
                    <Text style={styles.optionLabel}>Tipo</Text>
                    <Pressable
                      style={styles.selectField}
                      onPress={() => setSelectTarget("type")}
                    >
                      <Text style={styles.selectText}>{typeLabels[type]}</Text>
                      <Text style={styles.selectArrow}>⌄</Text>
                    </Pressable>
                  </View>

                  <View style={styles.optionGroup}>
                    <Text style={styles.optionLabel}>Status</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.statusRow}
                    >
                      {statusOptions.map((option) => (
                        <Pressable
                          key={option.value}
                          style={[
                            styles.statusButton,
                            status === option.value && styles.statusButtonActive,
                          ]}
                          onPress={() => setStatus(option.value)}
                        >
                          <Text
                            style={[
                              styles.statusButtonText,
                              status === option.value &&
                                styles.statusButtonTextActive,
                            ]}
                          >
                            {option.label}
                          </Text>
                        </Pressable>
                      ))}
                    </ScrollView>
                  </View>

                  <TextInput
                    style={styles.input}
                    placeholder="Descrição"
                    placeholderTextColor="#8d8a84"
                    value={description}
                    onChangeText={setDescription}
                  />
                  <View style={styles.optionGroup}>
                    <Text style={styles.optionLabel}>Onde voce esta</Text>

                    {isEpisodeBased(type) ? (
                      <View style={styles.episodeProgressRow}>
                        <View style={styles.episodeProgressCard}>
                          <Text style={styles.episodeProgressLabel}>Temporada</Text>
                          <View style={styles.episodeStepper}>
                            <Pressable
                              style={styles.episodeButton}
                              onPress={() => changeSeasonProgress(-1)}
                            >
                              <Text style={styles.episodeButtonText}>-</Text>
                            </Pressable>

                            <TextInput
                              style={styles.episodeInput}
                              keyboardType="number-pad"
                              placeholder="1"
                              placeholderTextColor="#8d8a84"
                              value={seasonProgress}
                              onChangeText={updateSeasonValue}
                            />

                            <Pressable
                              style={styles.episodeButton}
                              onPress={() => changeSeasonProgress(1)}
                            >
                              <Text style={styles.episodeButtonText}>+</Text>
                            </Pressable>
                          </View>
                        </View>

                        <View style={styles.episodeProgressCard}>
                          <Text style={styles.episodeProgressLabel}>Episodio</Text>
                          <View style={styles.episodeStepper}>
                            <Pressable
                              style={styles.episodeButton}
                              onPress={() => changeProgress(-1)}
                            >
                              <Text style={styles.episodeButtonText}>-</Text>
                            </Pressable>

                            <TextInput
                              style={styles.episodeInput}
                              keyboardType="number-pad"
                              placeholder="0"
                              placeholderTextColor="#8d8a84"
                              value={progress}
                              onChangeText={updateProgressValue}
                            />

                            <Pressable
                              style={styles.episodeButton}
                              onPress={() => changeProgress(1)}
                            >
                              <Text style={styles.episodeButtonText}>+</Text>
                            </Pressable>
                          </View>
                        </View>
                      </View>
                    ) : (
                      <View style={styles.progressControl}>
                        <Pressable
                          style={styles.progressButton}
                          onPress={() => changeProgress(-1)}
                        >
                          <Text style={styles.progressButtonText}>-</Text>
                        </Pressable>

                        <View style={styles.progressInputWrap}>
                          <Text style={styles.progressLabel}>{progressLabel}</Text>
                          <TextInput
                            style={styles.progressInput}
                            keyboardType="number-pad"
                            placeholder="0"
                            placeholderTextColor="#8d8a84"
                            value={progress}
                            onChangeText={updateProgressValue}
                          />
                        </View>

                        <Pressable
                          style={styles.progressButton}
                          onPress={() => changeProgress(1)}
                        >
                          <Text style={styles.progressButtonText}>+</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>

                  <Pressable style={styles.button} onPress={saveWork}>
                    <Text style={styles.buttonText}>
                      {editingId ? "Salvar alterações" : "Adicionar obra"}
                    </Text>
                  </Pressable>

                  {editingId ? (
                    <Pressable
                      style={styles.dangerButton}
                      onPress={confirmRemoveWork}
                    >
                      <Text style={styles.dangerButtonText}>Remover obra</Text>
                    </Pressable>
                  ) : null}

                  <Pressable
                    style={styles.secondaryButton}
                    onPress={clearForm}
                  >
                    <Text style={styles.secondaryButtonText}>Cancelar</Text>
                  </Pressable>
                </View>
              </View>
            </ScrollView>
            <View pointerEvents="none" style={styles.modalBottomCover} />
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        animationType="slide"
        transparent
        visible={selectTarget !== null}
        onRequestClose={() => setSelectTarget(null)}
      >
        <Pressable
          style={styles.selectionBackdrop}
          onPress={() => setSelectTarget(null)}
        >
          <Pressable style={styles.selectionSheet}>
            <Text style={styles.selectionTitle}>{selectTitle}</Text>

            {selectOptions.map((option) => (
              <Pressable
                key={option.value}
                style={styles.selectionOption}
                onPress={() => chooseOption(option.value)}
              >
                <Text
                  style={[
                    styles.selectionOptionText,
                    isSelectedOption(option.value) &&
                      styles.selectionOptionTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}

            <Pressable
              style={styles.secondaryButton}
              onPress={() => setSelectTarget(null)}
            >
              <Text style={styles.secondaryButtonText}>Cancelar</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f7f3ed",
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight ?? 0 : 0,
  },
  list: {
    paddingHorizontal: 10,
    paddingTop: 20,
    paddingBottom: 30,
  },
  header: {
    marginBottom: 18,
  },
  title: {
    fontSize: 40,
    fontWeight: "800",
    color: "#202126",
  },
  subtitle: {
    marginTop: 8,
    fontSize: 16,
    lineHeight: 22,
    color: "#565a66",
  },
  button: {
    height: 48,
    borderRadius: 8,
    backgroundColor: "#1f7668",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "800",
  },
  controls: {
    marginTop: 28,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ded7cd",
    backgroundColor: "#ffffff",
  },
  controlLabel: {
    color: "#565a66",
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 8,
    textTransform: "uppercase",
  },
  searchInput: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ded7cd",
    backgroundColor: "#fffdfa",
    paddingHorizontal: 12,
    color: "#202126",
    marginBottom: 16,
  },
  selectField: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ded7cd",
    backgroundColor: "#fffdfa",
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
    paddingHorizontal: 12,
  },
  selectText: {
    color: "#202126",
    fontSize: 15,
    fontWeight: "800",
  },
  selectArrow: {
    color: "#202126",
    fontSize: 18,
    fontWeight: "800",
  },
  statusRow: {
    gap: 8,
    paddingBottom: 16,
  },
  statusButton: {
    minHeight: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ded7cd",
    backgroundColor: "#fffdfa",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  statusButtonActive: {
    borderColor: "#1f7668",
    backgroundColor: "#1f7668",
  },
  statusButtonText: {
    color: "#202126",
    fontSize: 13,
    fontWeight: "800",
  },
  statusButtonTextActive: {
    color: "#ffffff",
  },
  favoriteFilterButton: {
    minHeight: 42,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ded7cd",
    backgroundColor: "#fffdfa",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  favoriteFilterButtonActive: {
    borderColor: "#1f7668",
    backgroundColor: "#1f7668",
  },
  favoriteFilterText: {
    color: "#202126",
    fontSize: 14,
    fontWeight: "800",
  },
  favoriteFilterTextActive: {
    color: "#ffffff",
  },
  libraryHeader: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 30,
    marginBottom: 18,
  },
  libraryTitle: {
    color: "#202126",
    fontSize: 24,
    fontWeight: "800",
  },
  resultCount: {
    color: "#565a66",
    fontSize: 15,
  },
  gridRow: {
    justifyContent: "space-between",
    marginBottom: 18,
  },
  card: {
    width: "48%",
  },
  cover: {
    aspectRatio: 2 / 3,
    borderRadius: 8,
    backgroundColor: "#496e9a",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  coverImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  coverText: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "800",
    padding: 16,
    textAlign: "center",
  },
  cardFavoriteBadge: {
    position: "absolute",
    right: 8,
    top: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardFavoriteText: {
    color: "#1f7668",
    fontSize: 17,
    fontWeight: "900",
  },
  cardTitle: {
    marginTop: 6,
    fontSize: 16,
    lineHeight: 18,
    fontWeight: "800",
    color: "#202126",
  },
  cardMeta: {
    height: 16,
    marginTop: 1,
    color: "#686b73",
    fontSize: 12,
    lineHeight: 16,
  },
  cardProgress: {
    height: 16,
    color: "#686b73",
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  emptyState: {
    minHeight: 240,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#b9afa2",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  emptyTitle: {
    color: "#202126",
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
  },
  emptyMessage: {
    color: "#565a66",
    fontSize: 16,
    lineHeight: 22,
    marginTop: 10,
    textAlign: "center",
  },
  emptyButton: {
    height: 44,
    borderRadius: 8,
    backgroundColor: "#1f7668",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 22,
    paddingHorizontal: 18,
  },
  modalKeyboard: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "#ffffff",
    position: "relative",
  },
  modalScrollContent: {
    flexGrow: 1,
    backgroundColor: "#ffffff",
    paddingTop: 20,
    paddingBottom: 56,
  },
  modalBottomCover: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: -80,
    height: 120,
    backgroundColor: "#ffffff",
  },
  detailScrollContent: {
    flexGrow: 1,
    justifyContent: "flex-end",
    paddingTop: 40,
  },
  detailScreen: {
    flex: 1,
    backgroundColor: "#f7f3ed",
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight ?? 0 : 0,
  },
  detailContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 30,
    gap: 18,
  },
  detailHeader: {
    minHeight: 44,
    justifyContent: "center",
  },
  backButton: {
    alignSelf: "flex-start",
    borderRadius: 8,
    paddingVertical: 8,
    paddingRight: 12,
  },
  backButtonText: {
    color: "#1f7668",
    fontSize: 16,
    fontWeight: "800",
  },
  detailPageTitle: {
    color: "#202126",
    fontSize: 32,
    fontWeight: "800",
    marginTop: 8,
  },
  modalSheet: {
    flexGrow: 1,
    backgroundColor: "#ffffff",
    padding: 20,
    paddingBottom: 34,
    gap: 16,
  },
  modalHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  modalTitle: {
    color: "#202126",
    fontSize: 22,
    fontWeight: "800",
  },
  detailCover: {
    aspectRatio: 2 / 3,
    width: "100%",
    maxHeight: 460,
    borderRadius: 8,
    backgroundColor: "#496e9a",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  detailCoverImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  detailCoverText: {
    color: "#ffffff",
    fontSize: 28,
    fontWeight: "800",
    padding: 24,
    textAlign: "center",
  },
  detailTitle: {
    color: "#202126",
    fontSize: 26,
    fontWeight: "800",
  },
  detailMeta: {
    color: "#686b73",
    fontSize: 15,
    marginTop: 4,
  },
  detailFavoriteButton: {
    minHeight: 42,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ded7cd",
    backgroundColor: "#fffdfa",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  detailFavoriteButtonActive: {
    borderColor: "#1f7668",
    backgroundColor: "#1f7668",
  },
  detailFavoriteText: {
    color: "#202126",
    fontSize: 14,
    fontWeight: "800",
  },
  detailFavoriteTextActive: {
    color: "#ffffff",
  },
  detailLabel: {
    color: "#686b73",
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 6,
    textTransform: "uppercase",
  },
  detailText: {
    color: "#202126",
    fontSize: 16,
    lineHeight: 23,
  },
  detailSection: {
    gap: 2,
  },
  detailProgressRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  detailProgressButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ece6dd",
  },
  detailProgressButtonText: {
    color: "#202126",
    fontSize: 20,
    fontWeight: "800",
  },
  detailProgressValue: {
    alignItems: "center",
    justifyContent: "center",
  },
  detailProgressLabel: {
    color: "#686b73",
    fontSize: 14,
    fontWeight: "800",
  },
  detailProgressNumber: {
    color: "#202126",
    fontSize: 21,
    fontWeight: "500",
  },
  detailActions: {
    gap: 12,
    marginTop: 4,
  },
  closeButton: {
    width: 42,
    height: 42,
    borderRadius: 8,
    backgroundColor: "#eee8df",
    alignItems: "center",
    justifyContent: "center",
  },
  closeButtonText: {
    color: "#202126",
    fontSize: 26,
    lineHeight: 28,
  },
  form: {
    gap: 12,
  },
  input: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ded7cd",
    backgroundColor: "#fffdfa",
    paddingHorizontal: 12,
    color: "#202126",
  },
  coverPicker: {
    minHeight: 170,
    borderRadius: 8,
    backgroundColor: "#fbf8f3",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  coverPickerText: {
    color: "#686b73",
    fontWeight: "800",
  },
  coverPreview: {
    width: "100%",
    height: 220,
    resizeMode: "cover",
  },
  optionGroup: {
    gap: 8,
  },
  optionLabel: {
    color: "#686b73",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  episodeProgressRow: {
    flexDirection: "row",
    gap: 10,
  },
  episodeProgressCard: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ded7cd",
    backgroundColor: "#fffdfa",
    padding: 10,
    gap: 8,
  },
  episodeProgressLabel: {
    color: "#686b73",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  episodeStepper: {
    height: 38,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  episodeButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ece6dd",
  },
  episodeButtonText: {
    color: "#202126",
    fontSize: 20,
    fontWeight: "800",
  },
  episodeInput: {
    width: 42,
    height: 36,
    color: "#202126",
    fontSize: 20,
    fontWeight: "800",
    padding: 0,
    textAlign: "center",
  },
  progressControl: {
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ded7cd",
    backgroundColor: "#fffdfa",
    alignItems: "center",
    flexDirection: "row",
    overflow: "hidden",
  },
  progressButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ece6dd",
  },
  progressButtonText: {
    color: "#202126",
    fontSize: 20,
    fontWeight: "800",
  },
  progressInputWrap: {
    flex: 1,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 10,
  },
  progressLabel: {
    color: "#686b73",
    fontSize: 14,
    fontWeight: "800",
  },
  progressInput: {
    width: 54,
    height: 36,
    color: "#202126",
    fontSize: 18,
    fontWeight: "800",
    padding: 0,
    textAlign: "center",
  },
  progressPreview: {
    display: "none",
  },
  secondaryButton: {
    height: 44,
    borderRadius: 8,
    backgroundColor: "#ece6dd",
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: "#202126",
    fontWeight: "800",
  },
  dangerButton: {
    height: 44,
    borderRadius: 8,
    backgroundColor: "#f2dfe1",
    alignItems: "center",
    justifyContent: "center",
  },
  dangerButtonText: {
    color: "#7f2530",
    fontWeight: "800",
  },
  selectionBackdrop: {
    flex: 1,
    backgroundColor: "rgba(34, 30, 26, 0.45)",
    justifyContent: "flex-end",
  },
  selectionSheet: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    backgroundColor: "#ffffff",
    padding: 18,
    paddingBottom: 26,
    gap: 8,
  },
  selectionTitle: {
    color: "#202126",
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 6,
  },
  selectionOption: {
    minHeight: 46,
    borderRadius: 8,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  selectionOptionText: {
    color: "#202126",
    fontSize: 16,
    fontWeight: "700",
  },
  selectionOptionTextActive: {
    color: "#1f7668",
    fontWeight: "900",
  },
});
